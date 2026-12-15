import React, { useState } from 'react';
import { Crown, CheckCircle2, XCircle, Image as ImageIcon, X, RefreshCw } from 'lucide-react';
import {
  PaymentRequestDoc,
  reviewAdminPaymentRequest,
} from '../services/api.js';

interface AdminPaymentsPanelProps {
  adminKey: string;
  requests: PaymentRequestDoc[];
  onRefresh: () => void;
  onUpdated: (updated: PaymentRequestDoc) => void;
}

export const AdminPaymentsPanel: React.FC<AdminPaymentsPanelProps> = ({
  adminKey,
  requests,
  onRefresh,
  onUpdated,
}) => {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const handleAction = async (reqDoc: PaymentRequestDoc, action: 'approve' | 'reject') => {
    const id = reqDoc.requestId || reqDoc._id;
    setProcessingId(id);
    setErrorMsg(null);
    try {
      const updated = await reviewAdminPaymentRequest(
        id,
        action,
        adminKey,
        noteById[id]?.trim() || undefined
      );
      onUpdated(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || `Failed to ${action} payment request.`);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-amber-200/80 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Crown className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Payment Approvals (Direct UPI + UTR)
            </h2>
            <p className="text-[11px] text-slate-500">
              Verify 12-digit UTR numbers in your UPI app and click Approve &amp; Unlock.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {pendingCount} Pending
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh payment requests"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      {requests.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">
          No Direct UPI UTR payment requests submitted yet.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {requests.map((tx) => {
            const id = tx.requestId || tx._id;
            return (
              <div
                key={id}
                className="flex flex-col gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{tx.studentName}</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                        ₹{tx.amount} • {tx.itemTitle}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          tx.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : tx.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-600">
                      Order: {tx.orderCode} • UTR: <strong>{tx.utrNumber}</strong> • To: {tx.upiId}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {tx.screenshotDataUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImg(tx.screenshotDataUrl!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Screenshot</span>
                      </button>
                    )}
                    {tx.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={processingId === id}
                          onClick={() => void handleAction(tx, 'approve')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve &amp; Unlock</span>
                        </button>
                        <button
                          type="button"
                          disabled={processingId === id}
                          onClick={() => void handleAction(tx, 'reject')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {tx.status === 'pending' && (
                  <input
                    type="text"
                    value={noteById[id] || ''}
                    onChange={(e) => setNoteById((prev) => ({ ...prev, [id]: e.target.value }))}
                    placeholder="Optional admin note (e.g., UTR mismatch / verified in PhonePe)..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-md w-full bg-white rounded-2xl p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-900 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImg}
              alt="Student UPI Screenshot"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
