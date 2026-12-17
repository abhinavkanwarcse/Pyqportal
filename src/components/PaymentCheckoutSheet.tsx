import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isCapacitorApk } from '../services/nativeBridge.js';
import { createPortal } from 'react-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  ArrowLeft,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Loader2,
  Clock,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { UserAccessStatus, UserDoc } from '../types.js';
import {
  DirectUpiConfig,
  PaymentRequestDoc,
  getDirectUpiConfig,
  getMyPaymentRequests,
  getUserAccessStatus,
  submitDirectUpiRequest,
} from '../services/api.js';
import { useVisualViewportOffset } from '../hooks/useVisualViewportOffset.js';
import { dispatchMobileNotification } from '../services/mobileNotifications.js';

export interface PaymentCheckoutSheetProps {
  isOpen: boolean;
  plan?: 'monthly' | 'semester';
  resourceId?: string;
  itemTitle?: string;
  currentUser?: UserDoc | null;
  onClose: () => void;
  onSubmitted?: (req: PaymentRequestDoc) => void;
  onApproved?: (status: UserAccessStatus) => void;
}

export const PaymentCheckoutSheet: React.FC<PaymentCheckoutSheetProps> = ({
  isOpen,
  plan = 'monthly',
  resourceId,
  itemTitle,
  currentUser,
  onClose,
  onSubmitted,
  onApproved,
}) => {
  const keyboardOffset = useVisualViewportOffset();
  const [config, setConfig] = useState<DirectUpiConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrInput, setUtrInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pendingRequest, setPendingRequest] = useState<PaymentRequestDoc | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const qrCanvasWrapperRef = useRef<HTMLDivElement | null>(null);

  const studentName = currentUser?.name || 'IIIT-NR Student';
  const studentEmail =
    currentUser?.email && currentUser.email.includes('@')
      ? currentUser.email
      : 'student@iiitnr.edu.in';

  const platform = useMemo(() => {
    if (typeof navigator === 'undefined') {
      return { isApk: false, isAndroid: false, isIos: false };
    }
    const ua = navigator.userAgent || '';
    const isApk = isCapacitorApk() || /;\s*wv\)/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    return { isApk, isAndroid, isIos };
  }, []);

  const loadData = async () => {
    setLoadingConfig(true);
    setErrorMsg(null);
    try {
      const [cfg, myReqs] = await Promise.all([
        getDirectUpiConfig(plan, resourceId),
        getMyPaymentRequests(),
      ]);
      setConfig(cfg);
      const matchingPending = (myReqs.requests || []).find(
        (r) =>
          r.status === 'pending' &&
          (resourceId ? r.resourceId === resourceId : !r.resourceId)
      );
      setPendingRequest(matchingPending || null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Direct UPI details.');
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setShowCancelConfirm(false);
      setErrorMsg(null);
      setUtrInput('');
      return;
    }
    void loadData();
  }, [isOpen, plan, resourceId]);

  // Android Hardware Back + Browser Popstate Guard
  useEffect(() => {
    if (!isOpen || pendingRequest) return;
    const marker = { directUpiCheckoutOpen: true };
    try {
      window.history.pushState(marker, '');
    } catch {
      // ignore
    }
    const onPopState = () => {
      setShowCancelConfirm(true);
      try {
        window.history.pushState(marker, '');
      } catch {
        // ignore
      }
    };
    window.addEventListener('popstate', onPopState);

    let capBackHandle: { remove?: () => void } | null = null;
    const capApp = (window as any).Capacitor?.Plugins?.App;
    if (capApp?.addListener) {
      Promise.resolve(
        capApp.addListener('backButton', () => {
          setShowCancelConfirm(true);
        })
      )
        .then((handle) => {
          capBackHandle = handle;
        })
        .catch(() => null);
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      try {
        capBackHandle?.remove?.();
      } catch {
        // ignore
      }
    };
  }, [isOpen, pendingRequest]);

  // Poll pending request status every 5s so Admin approval unlocks immediately
  useEffect(() => {
    if (!isOpen || !pendingRequest || pendingRequest.status !== 'pending') return;
    const interval = window.setInterval(async () => {
      try {
        const myReqs = await getMyPaymentRequests();
        const found = (myReqs.requests || []).find(
          (r) => r.requestId === pendingRequest.requestId
        );
        if (found) {
          setPendingRequest(found);
          if (found.status === 'approved') {
            void dispatchMobileNotification({
              id: `pro-approved-${found.requestId}`,
              title: 'Pro Pass Approved!',
              body: `Your UPI UTR (${found.utrNumber}) was verified. ${found.itemTitle} is now unlocked.`,
              dedupe: true,
            });
            const access = await getUserAccessStatus();
            onApproved?.(access);
          }
        }
      } catch {
        // ignore transient errors
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isOpen, pendingRequest?.requestId, pendingRequest?.status]);

  if (!isOpen) return null;

  const launchExternalUpiIntent = (uri: string) => {
    const capApp = (window as any).Capacitor?.Plugins?.App;
    if (capApp?.openUrl) {
      void capApp.openUrl({ url: uri }).catch(() => {
        window.open(uri, '_system');
      });
      return;
    }
    if (platform.isApk) {
      window.open(uri, '_system');
      return;
    }
    const a = document.createElement('a');
    a.href = uri;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const launchIosUpiApp = (schemePrefix: 'tez://upi/pay' | 'phonepe://pay' | 'paytmmp://pay') => {
    if (!config) return;
    const query = config.upiUri.split('?')[1] || '';
    window.location.href = `${schemePrefix}?${query}`;
  };

  const handleCopyUpi = async () => {
    if (!config?.upiId) return;
    try {
      await navigator.clipboard.writeText(config.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSaveOrShareQr = async () => {
    const canvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `AcademiaPYQ-${config?.orderCode || 'UPI'}.png`, {
        type: 'image/png',
      });
      if (navigator.share && (navigator as any).canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'AcademiaPYQ Direct UPI QR',
          text: `Pay ₹${config?.amount || 49} (${config?.orderCode || ''})`,
          files: [file],
        });
        return;
      }
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `AcademiaPYQ-${config?.orderCode || 'UPI'}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setErrorMsg('Unable to share QR right now. Please take a screenshot to pay.');
    }
  };

  const handleSubmitUtrRequest = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanUtr = utrInput.replace(/\D/g, '');
    if (!/^\d{12}$/.test(cleanUtr)) {
      setErrorMsg('Please enter the exact 12-digit numeric UPI UTR / Reference ID.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await submitDirectUpiRequest({
        studentName,
        studentEmail,
        plan,
        resourceId,
        orderCode: config?.orderCode,
        utrNumber: cleanUtr,
      });
      setPendingRequest(created);
      setUtrInput('');
      onSubmitted?.(created);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to submit UTR request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualStatusRefresh = async () => {
    if (!pendingRequest) return;
    setRefreshingStatus(true);
    try {
      const myReqs = await getMyPaymentRequests();
      const found = (myReqs.requests || []).find(
        (r) => r.requestId === pendingRequest.requestId
      );
      if (found) {
        setPendingRequest(found);
        if (found.status === 'approved') {
          const access = await getUserAccessStatus();
          onApproved?.(access);
        }
      }
    } finally {
      setRefreshingStatus(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-[#F8FAFC] select-none">
      {/* Top Order Bar & APK Back Guard */}
      <header className="shrink-0 pt-safe bg-white/95 dark:bg-[#0D1322]/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (pendingRequest ? onClose() : setShowCancelConfirm(true))}
            className="min-h-[44px] min-w-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-xs font-extrabold transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="text-xs sm:text-sm font-extrabold truncate">
              {itemTitle || config?.itemTitle || 'AcademiaPYQ Pro Pass'}
            </p>
            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-[#94A3B8]">
              <span className="font-mono font-bold text-indigo-600 dark:text-[#22D3EE]">
                ₹{config?.amount ?? (plan === 'semester' ? 149 : 49)}
              </span>
              {config?.orderCode && (
                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold">
                  {config.orderCode}
                </span>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-lime-400/15 border border-emerald-200 dark:border-lime-400/35 text-emerald-700 dark:text-[#84CC16] text-[10px] font-extrabold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Direct Campus UPI</span>
            <span className="sm:hidden">UPI 0%</span>
          </span>
        </div>
      </header>

      {/* Center Scrollable Stage */}
      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <div className="max-w-2xl mx-auto space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/40 text-rose-700 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loadingConfig && !config ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-slate-500 dark:text-[#94A3B8]">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-[#22D3EE]" />
              <span>Loading Direct Campus UPI details...</span>
            </div>
          ) : pendingRequest ? (
            <div className="rounded-3xl border border-amber-200 dark:border-amber-400/35 bg-white dark:bg-slate-900/90 p-6 text-center space-y-4 shadow-lg">
              {pendingRequest.status === 'approved' ? (
                <>
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-lime-400/20 text-emerald-600 dark:text-[#84CC16] flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-extrabold">Payment Approved &amp; Unlocked!</h3>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    Your UTR {pendingRequest.utrNumber} has been verified by Admin.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full min-h-[48px] rounded-2xl bg-emerald-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-sm font-extrabold cursor-pointer"
                  >
                    Continue to Unlocked Content
                  </button>
                </>
              ) : pendingRequest.status === 'rejected' ? (
                <>
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 flex items-center justify-center">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-extrabold">UTR Verification Rejected</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {pendingRequest.adminNote ||
                      'Admin could not match this UTR. Please check your 12-digit UTR and resubmit.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPendingRequest(null)}
                    className="w-full min-h-[48px] rounded-2xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 text-sm font-extrabold cursor-pointer"
                  >
                    Resubmit Valid 12-Digit UTR
                  </button>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-[#F59E0B] flex items-center justify-center">
                    <Clock className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-extrabold">Pending Admin Verification</h3>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      Your UTR request has been sent to Admin. Access unlocks automatically once approved.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 p-4 text-left text-xs space-y-1.5 font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Order Code</span>
                      <span className="font-bold">{pendingRequest.orderCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">12-Digit UTR</span>
                      <span className="font-bold">{pendingRequest.utrNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Amount</span>
                      <span className="font-bold">₹{pendingRequest.amount}</span>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleManualStatusRefresh()}
                      disabled={refreshingStatus}
                      className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshingStatus ? 'animate-spin' : ''}`} />
                      <span>Check Status</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 min-h-[48px] rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            config && (
              <>
                {/* Step 1: Pay via Installed UPI App or Scan QR Code */}
                <section className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="text-sm font-extrabold">
                      Step 1 — Pay ₹{config.amount} via UPI App or QR
                    </h2>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-[#94A3B8]">
                      Ref: {config.orderCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="flex flex-col items-center gap-2.5">
                      <div
                        ref={qrCanvasWrapperRef}
                        className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs"
                      >
                        <QRCodeCanvas value={config.upiUri} size={172} includeMargin />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSaveOrShareQr()}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-xs font-bold cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Save / Share QR</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Campus UPI ID (0% Fee)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <code className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 text-xs font-mono font-bold truncate">
                            {config.upiId}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopyUpi()}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                            title="Copy UPI ID"
                          >
                            {copiedUpi ? (
                              <Check className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {platform.isIos ? (
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => launchIosUpiApp('tez://upi/pay')}
                            className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950 text-xs font-bold cursor-pointer"
                          >
                            GPay
                          </button>
                          <button
                            type="button"
                            onClick={() => launchIosUpiApp('phonepe://pay')}
                            className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950 text-xs font-bold cursor-pointer"
                          >
                            PhonePe
                          </button>
                          <button
                            type="button"
                            onClick={() => launchIosUpiApp('paytmmp://pay')}
                            className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950 text-xs font-bold cursor-pointer"
                          >
                            Paytm
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => launchExternalUpiIntent(config.upiUri)}
                          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Pay with Installed UPI App (₹{config.amount})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* Step 2: Submit 12-Digit UPI UTR / Reference ID */}
                <section className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 p-4 sm:p-5 space-y-3">
                  <h2 className="text-sm font-extrabold">
                    Step 2 — Submit 12-Digit UPI UTR / Reference ID
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    Find the 12-digit UTR / Transaction ID in your PhonePe, GPay, or Paytm payment receipt.
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="Enter 12-digit UTR (e.g., 432198765432)"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-base font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                  />

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-mono text-slate-500">
                      {utrInput.length}/12 digits
                    </span>
                  </div>
                </section>
              </>
            )
          )}
        </div>
      </main>

      {/* Pinned Bottom Submit Button */}
      {!pendingRequest && (
        <footer
          style={{ marginBottom: keyboardOffset ? `${keyboardOffset}px` : undefined }}
          className="shrink-0 px-4 pt-3 pb-safe bg-white/95 dark:bg-[#0D1322]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-white/10"
        >
          <div className="max-w-2xl mx-auto pb-2">
            <button
              type="button"
              disabled={submitting || utrInput.replace(/\D/g, '').length !== 12}
              onClick={() => void handleSubmitUtrRequest()}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#22D3EE] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:brightness-105 transition cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>
                {submitting ? 'Submitting UTR Request...' : 'Submit 12-Digit UTR for Approval'}
              </span>
            </button>
          </div>
        </footer>
      )}

      {/* Custom In-App Cancel Confirmation Modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-white/15 p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold">Leave Direct UPI Checkout?</h3>
            <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
              If you already paid via UPI, make sure to submit your 12-digit UTR before closing.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                Stay Here
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelConfirm(false);
                  onClose();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Close Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
