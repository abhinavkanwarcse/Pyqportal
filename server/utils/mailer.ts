import nodemailer from 'nodemailer';

export interface SendOtpEmailResult {
  delivered: boolean;
  mode: 'smtp' | 'resend' | 'dev_console';
}

export async function sendOtpEmail(
  toEmail: string,
  otpCode: string,
  recipientName?: string
): Promise<SendOtpEmailResult> {
  const safeName = recipientName?.trim() || 'Student';
  const subject = `${otpCode} is your AcademiaPYQ verification code`;
  const text = `Hi ${safeName},\n\nYour AcademiaPYQ verification code is: ${otpCode}\nThis code expires in 10 minutes.\n\nIf you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
      <h2 style="margin: 0 0 8px; color: #0f172a;">AcademiaPYQ Verification</h2>
      <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">
        Hi ${safeName}, use the 6-digit code below to verify your <strong>@iiitnr.edu.in</strong> email address:
      </p>
      <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; text-align: center; padding: 16px; background: #f1f5f9; border-radius: 12px; color: #4f46e5; margin-bottom: 16px;">
        ${otpCode}
      </div>
      <p style="margin: 0; color: #64748b; font-size: 12px;">
        This OTP expires in 10 minutes. Never share it with anyone.
      </p>
    </div>
  `;

  // 1. Resend API (optional)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const from = process.env.SMTP_FROM?.trim() || 'AcademiaPYQ <onboarding@resend.dev>';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend email delivery failed: ${errText}`);
    }
    return { delivered: true, mode: 'resend' };
  }

  // 2. Standard SMTP / Gmail App Password
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM?.trim() || `"AcademiaPYQ" <${smtpUser}>`,
      to: toEmail,
      subject,
      text,
      html,
    });
    return { delivered: true, mode: 'smtp' };
  }

  // 3. Unconfigured in production -> fail closed so fake emails cannot register
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Email OTP service is not configured. Set SMTP_USER & SMTP_PASS (or RESEND_API_KEY) on the server.'
    );
  }

  // 4. Local development fallback -> print OTP to server terminal for testing
  console.log(`[Auth OTP - Dev Mode] Email: ${toEmail} | Code: ${otpCode}`);
  return { delivered: false, mode: 'dev_console' };
}
