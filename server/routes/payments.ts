import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDBConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import PaymentRequest from '../models/PaymentRequest.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import { requireAdmin } from '../middleware/adminAuth.js';

const router = Router();

const PLAN_PRICING: Record<'monthly' | 'semester', { amount: number; days: number; title: string }> = {
  monthly: { amount: 49, days: 30, title: 'AcademiaPYQ Pro Pass (Monthly · 30 Days)' },
  semester: { amount: 149, days: 180, title: 'AcademiaPYQ Pro Pass (Semester · 180 Days)' },
};

const memoryRequests: any[] = [];
const memoryProUsers = new Map<
  string,
  { isProSubscriber: boolean; proPlan: 'monthly' | 'semester'; proExpiryDate: string }
>();

export function clearMemoryProStatus(userKey: string): void {
  memoryProUsers.delete(userKey);
  for (const r of memoryRequests) {
    if (r.userId === userKey && r.status === 'approved') {
      r.status = 'rejected';
      r.adminNote = 'Deactivated by user reset';
    }
  }
}

function isProActiveNow(isPro?: boolean, expiry?: Date | string | null): boolean {
  if (!isPro || !expiry) return false;
  const ts = new Date(expiry).getTime();
  return Number.isFinite(ts) && ts > Date.now();
}

async function resolveUserByKey(userKey: string) {
  if (!userKey || !isDBConnected()) return null;
  if (userKey.startsWith('user:')) {
    const id = userKey.slice('user:'.length);
    if (mongoose.Types.ObjectId.isValid(id)) return User.findById(id);
  }
  if (userKey.startsWith('email:')) {
    const email = userKey.slice('email:'.length).toLowerCase().trim();
    return User.findOne({ email });
  }
  return null;
}

function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `APQ-${num}`;
}

function getConfiguredUpi(): { upiId: string; merchantName: string } {
  const upiId =
    process.env.ADMIN_UPI_ID?.trim() ||
    process.env.MERCHANT_UPI_ID?.trim() ||
    '6265021647-2@ybl';
  const merchantName = process.env.MERCHANT_NAME?.trim() || 'AcademiaPYQ';
  return { upiId, merchantName };
}

/**
 * GET /api/payments/upi-config?plan=monthly|semester&resourceId=...
 * Computes exact price server-side from MongoDB/plan table and returns Direct UPI QR/deep-link config.
 */
router.get('/upi-config', async (req: Request, res: Response): Promise<void> => {
  try {
    const plan: 'monthly' | 'semester' =
      req.query.plan === 'semester' ? 'semester' : 'monthly';
    const resourceId = req.query.resourceId ? String(req.query.resourceId).trim() : undefined;

    let amount = PLAN_PRICING[plan].amount;
    let itemTitle = PLAN_PRICING[plan].title;

    if (resourceId) {
      amount = 49;
      itemTitle = 'Pro Resource Unlock';
      if (isDBConnected() && mongoose.Types.ObjectId.isValid(resourceId)) {
        const resDoc: any = await Resource.findById(resourceId).lean();
        if (resDoc) {
          itemTitle = resDoc.title || itemTitle;
          if (typeof resDoc.priceInr === 'number' && resDoc.priceInr > 0) {
            amount = resDoc.priceInr;
          }
        }
      }
    }

    const orderCode = generateOrderCode();
    const { upiId, merchantName } = getConfiguredUpi();
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      merchantName
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(orderCode)}`;

    res.status(200).json({
      success: true,
      data: {
        upiId,
        merchantName,
        amount,
        plan,
        resourceId: resourceId || null,
        itemTitle,
        orderCode,
        upiUri,
        configured: true,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load UPI config',
      error: error.message,
    });
  }
});

/**
 * POST /api/payments/submit-request
 * Submits a 12-digit UPI UTR + optional screenshot (<= 2MB) into PaymentRequest for Admin approval.
 */
router.post('/submit-request', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey = 'guest',
      studentName = 'IIIT-NR Student',
      studentEmail = '',
      plan: rawPlan = 'monthly',
      resourceId,
      orderCode,
      utrNumber,
      screenshotDataUrl,
    } = req.body;

    const cleanUtr = String(utrNumber || '').replace(/\D/g, '').trim();
    if (!/^\d{12}$/.test(cleanUtr)) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid 12-digit numeric UPI UTR / Reference ID.',
      });
      return;
    }

    if (screenshotDataUrl && String(screenshotDataUrl).length > 2_800_000) {
      res.status(400).json({
        success: false,
        message: 'Payment screenshot must be 2MB or smaller.',
      });
      return;
    }

    const plan: 'monthly' | 'semester' = rawPlan === 'semester' ? 'semester' : 'monthly';
    const key = String(userKey).trim();
    const cleanResourceId = resourceId ? String(resourceId).trim() : undefined;

    let amount = PLAN_PRICING[plan].amount;
    let itemTitle = PLAN_PRICING[plan].title;
    if (cleanResourceId) {
      amount = 49;
      itemTitle = 'Pro Resource Unlock';
      if (isDBConnected() && mongoose.Types.ObjectId.isValid(cleanResourceId)) {
        const resDoc: any = await Resource.findById(cleanResourceId).lean();
        if (resDoc) {
          itemTitle = resDoc.title || itemTitle;
          if (typeof resDoc.priceInr === 'number' && resDoc.priceInr > 0) {
            amount = resDoc.priceInr;
          }
        }
      }
    }

    const { upiId } = getConfiguredUpi();
    const cleanOrderCode = String(orderCode || generateOrderCode()).trim();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (isDBConnected()) {
      const dupUtr = await PaymentRequest.findOne({ utrNumber: cleanUtr }).lean();
      if (dupUtr) {
        res.status(409).json({
          success: false,
          message: 'This 12-digit UTR number has already been submitted.',
        });
        return;
      }

      const dupPendingFilter: any = { userId: key, status: 'pending' };
      if (cleanResourceId) {
        dupPendingFilter.resourceId = cleanResourceId;
      } else {
        dupPendingFilter.resourceId = { $exists: false };
      }
      const dupPending = await PaymentRequest.findOne(dupPendingFilter).lean();
      if (dupPending) {
        res.status(409).json({
          success: false,
          message: 'You already have a pending verification request for this item.',
          data: dupPending,
        });
        return;
      }

      const created = await PaymentRequest.create({
        requestId,
        orderCode: cleanOrderCode,
        userId: key,
        studentName: String(studentName).trim() || 'IIIT-NR Student',
        studentEmail: String(studentEmail).trim(),
        resourceId: cleanResourceId,
        plan: cleanResourceId ? undefined : plan,
        itemTitle,
        amount,
        utrNumber: cleanUtr,
        upiId,
        screenshotDataUrl: screenshotDataUrl ? String(screenshotDataUrl) : undefined,
        status: 'pending',
      });

      res.status(201).json({ success: true, data: created });
      return;
    }

    if (memoryRequests.some((r) => r.utrNumber === cleanUtr)) {
      res.status(409).json({
        success: false,
        message: 'This 12-digit UTR number has already been submitted.',
      });
      return;
    }
    if (
      memoryRequests.some(
        (r) =>
          r.userId === key &&
          r.status === 'pending' &&
          (cleanResourceId ? r.resourceId === cleanResourceId : !r.resourceId)
      )
    ) {
      res.status(409).json({
        success: false,
        message: 'You already have a pending verification request for this item.',
      });
      return;
    }

    const fallback = {
      _id: requestId,
      requestId,
      orderCode: cleanOrderCode,
      userId: key,
      studentName: String(studentName).trim() || 'IIIT-NR Student',
      studentEmail: String(studentEmail).trim(),
      resourceId: cleanResourceId,
      plan: cleanResourceId ? undefined : plan,
      itemTitle,
      amount,
      utrNumber: cleanUtr,
      upiId,
      screenshotDataUrl: screenshotDataUrl ? String(screenshotDataUrl) : undefined,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    memoryRequests.unshift(fallback);
    res.status(201).json({ success: true, data: fallback });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to submit UPI payment request',
      error: error.message,
    });
  }
});

/**
 * Legacy alias POST /api/payments/submit-utr -> forwards to submit-request semantics
 */
router.post('/submit-utr', async (req: Request, res: Response): Promise<void> => {
  const cleanUtr = String(req.body?.utrNumber || '').replace(/\D/g, '').trim();
  if (!/^\d{12}$/.test(cleanUtr)) {
    res.status(400).json({
      success: false,
      message: 'Please enter a valid 12-digit numeric UPI UTR / Reference ID.',
    });
    return;
  }
  req.url = '/submit-request';
  (router as any).handle(req, res);
});

/**
 * GET /api/payments/my-requests?userKey=...
 * Returns the student's PaymentRequests + active Pro subscription status.
 */
router.get('/my-requests', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();

    if (isDBConnected()) {
      const requests = await PaymentRequest.find({ userId: userKey })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
      const user = await resolveUserByKey(userKey);
      const memPro = memoryProUsers.get(userKey);
      if (memPro && !isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate)) {
        memoryProUsers.delete(userKey);
      }

      let isPro = false;
      let activePlan: 'monthly' | 'semester' | null = null;
      let activeExpiry: string | null = null;

      if (user) {
        if (isProActiveNow(user.isProSubscriber, user.proExpiryDate)) {
          isPro = true;
          activePlan = (user.proPlan as 'monthly' | 'semester') || 'monthly';
          activeExpiry = user.proExpiryDate ? new Date(user.proExpiryDate).toISOString() : null;
        } else if (user.isProSubscriber || user.proExpiryDate || user.proPlan) {
          user.isProSubscriber = false;
          user.proPlan = undefined;
          user.proExpiryDate = undefined;
          await user.save().catch(() => null);
        }
      } else if (memPro && isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate)) {
        isPro = true;
        activePlan = memPro.proPlan;
        activeExpiry = memPro.proExpiryDate;
      }

      res.status(200).json({
        success: true,
        data: {
          requests,
          latestRequest: requests[0] || null,
          isProSubscriber: isPro,
          proPlan: activePlan,
          proExpiryDate: activeExpiry,
        },
      });
      return;
    }

    const requests = memoryRequests.filter((r) => r.userId === userKey);
    const memPro = memoryProUsers.get(userKey);
    const memActive = Boolean(memPro && isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate));
    if (memPro && !memActive) memoryProUsers.delete(userKey);

    res.status(200).json({
      success: true,
      data: {
        requests,
        latestRequest: requests[0] || null,
        isProSubscriber: memActive,
        proPlan: memActive ? memPro!.proPlan : null,
        proExpiryDate: memActive ? memPro!.proExpiryDate : null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load payment requests',
      error: error.message,
    });
  }
});

/**
 * GET /api/payments/my-status?userKey=...
 * Compatibility endpoint returning latestTransaction + active Pro status.
 */
router.get('/my-status', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();

    if (isDBConnected()) {
      const latestReq = await PaymentRequest.findOne({ userId: userKey })
        .sort({ createdAt: -1 })
        .lean();
      const user = await resolveUserByKey(userKey);
      const memPro = memoryProUsers.get(userKey);
      if (memPro && !isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate)) {
        memoryProUsers.delete(userKey);
      }

      let isPro = false;
      let activePlan: 'monthly' | 'semester' | null = null;
      let activeExpiry: string | null = null;

      if (user) {
        if (isProActiveNow(user.isProSubscriber, user.proExpiryDate)) {
          isPro = true;
          activePlan = (user.proPlan as 'monthly' | 'semester') || 'monthly';
          activeExpiry = user.proExpiryDate ? new Date(user.proExpiryDate).toISOString() : null;
        } else if (user.isProSubscriber || user.proExpiryDate || user.proPlan) {
          user.isProSubscriber = false;
          user.proPlan = undefined;
          user.proExpiryDate = undefined;
          await user.save().catch(() => null);
        }
      } else if (memPro && isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate)) {
        isPro = true;
        activePlan = memPro.proPlan;
        activeExpiry = memPro.proExpiryDate;
      }

      res.status(200).json({
        success: true,
        data: {
          latestTransaction: latestReq
            ? {
                ...latestReq,
                status:
                  latestReq.status === 'approved'
                    ? 'verified'
                    : latestReq.status,
              }
            : null,
          isProSubscriber: isPro,
          proPlan: activePlan,
          proExpiryDate: activeExpiry,
        },
      });
      return;
    }

    const latestReq = memoryRequests.find((r) => r.userId === userKey) || null;
    const memPro = memoryProUsers.get(userKey);
    const memActive = Boolean(memPro && isProActiveNow(memPro.isProSubscriber, memPro.proExpiryDate));
    if (memPro && !memActive) memoryProUsers.delete(userKey);

    res.status(200).json({
      success: true,
      data: {
        latestTransaction: latestReq
          ? {
              ...latestReq,
              status: latestReq.status === 'approved' ? 'verified' : latestReq.status,
            }
          : null,
        isProSubscriber: memActive,
        proPlan: memActive ? memPro!.proPlan : null,
        proExpiryDate: memActive ? memPro!.proExpiryDate : null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load payment status',
      error: error.message,
    });
  }
});

/**
 * Shared Admin Handlers (mounted on both /api/admin/payments and /api/payments/admin/*)
 */
export async function listAdminPaymentRequests(_req: Request, res: Response): Promise<void> {
  try {
    if (isDBConnected()) {
      const items = await PaymentRequest.find({})
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      res.status(200).json({ success: true, data: items });
      return;
    }
    res.status(200).json({ success: true, data: memoryRequests });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment requests',
      error: error.message,
    });
  }
}

export async function reviewAdminPaymentRequest(req: Request, res: Response): Promise<void> {
  try {
    const requestId = String(req.params.requestId || req.params.id || '').trim();
    const action = req.body?.action === 'reject' ? 'reject' : 'approve';
    const adminNote = req.body?.adminNote ? String(req.body.adminNote).trim() : undefined;
    const reviewedBy = (req as any).adminUser?.email || 'Admin';

    if (isDBConnected()) {
      const filter: any = mongoose.Types.ObjectId.isValid(requestId)
        ? { $or: [{ _id: requestId }, { requestId }] }
        : { requestId };
      const reqDoc = await PaymentRequest.findOne(filter);
      if (!reqDoc) {
        res.status(404).json({ success: false, message: 'Payment request not found' });
        return;
      }

      if (action === 'reject') {
        reqDoc.status = 'rejected';
        if (adminNote) reqDoc.adminNote = adminNote;
        reqDoc.reviewedBy = reviewedBy;
        reqDoc.reviewedAt = new Date();
        await reqDoc.save();
        res.status(200).json({ success: true, data: reqDoc });
        return;
      }

      reqDoc.status = 'approved';
      if (adminNote) reqDoc.adminNote = adminNote;
      reqDoc.reviewedBy = reviewedBy;
      reqDoc.reviewedAt = new Date();
      await reqDoc.save();

      const plan: 'monthly' | 'semester' = reqDoc.plan === 'semester' ? 'semester' : 'monthly';
      const days = PLAN_PRICING[plan].days;
      const expiry = new Date(Date.now() + days * 86400000);
      const user = await resolveUserByKey(reqDoc.userId);
      if (user) {
        if (reqDoc.resourceId && mongoose.Types.ObjectId.isValid(reqDoc.resourceId)) {
          const ids = (user.unlockedResourceIds || []).map((id: any) => id.toString());
          if (!ids.includes(reqDoc.resourceId)) {
            user.unlockedResourceIds.push(new mongoose.Types.ObjectId(reqDoc.resourceId) as any);
          }
        } else {
          user.isProSubscriber = true;
          user.proPlan = plan;
          user.proExpiryDate = expiry;
        }
        await user.save();
      }

      if (!reqDoc.resourceId) {
        memoryProUsers.set(reqDoc.userId, {
          isProSubscriber: true,
          proPlan: plan,
          proExpiryDate: expiry.toISOString(),
        });
      }

      await PaymentTransaction.findOneAndUpdate(
        { utrNumber: reqDoc.utrNumber },
        {
          $setOnInsert: {
            userId: user?._id,
            userKey: reqDoc.userId,
            studentName: reqDoc.studentName,
            studentEmail: reqDoc.studentEmail,
            plan,
            amount: reqDoc.amount,
            currency: 'INR',
            utrNumber: reqDoc.utrNumber,
            upiId: reqDoc.upiId,
          },
          $set: { status: 'verified' },
        },
        { upsert: true }
      ).catch(() => null);

      res.status(200).json({ success: true, data: reqDoc });
      return;
    }

    const memReq = memoryRequests.find(
      (r) => r.requestId === requestId || r._id === requestId
    );
    if (!memReq) {
      res.status(404).json({ success: false, message: 'Payment request not found' });
      return;
    }
    memReq.status = action === 'reject' ? 'rejected' : 'approved';
    if (adminNote) memReq.adminNote = adminNote;
    memReq.reviewedBy = reviewedBy;
    memReq.reviewedAt = new Date().toISOString();

    if (action === 'approve' && !memReq.resourceId) {
      const plan: 'monthly' | 'semester' = memReq.plan === 'semester' ? 'semester' : 'monthly';
      const days = PLAN_PRICING[plan].days;
      memoryProUsers.set(memReq.userId, {
        isProSubscriber: true,
        proPlan: plan,
        proExpiryDate: new Date(Date.now() + days * 86400000).toISOString(),
      });
    }

    res.status(200).json({ success: true, data: memReq });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to review payment request',
      error: error.message,
    });
  }
}

router.get('/admin/list', requireAdmin, listAdminPaymentRequests);
router.patch('/admin/:id/approve', requireAdmin, (req, res) => {
  req.body = { ...(req.body || {}), action: 'approve' };
  return reviewAdminPaymentRequest(req, res);
});
router.patch('/admin/:id/reject', requireAdmin, (req, res) => {
  req.body = { ...(req.body || {}), action: 'reject' };
  return reviewAdminPaymentRequest(req, res);
});

export default router;
