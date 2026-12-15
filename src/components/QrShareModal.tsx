import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Copy, Check, Download, Share2, ExternalLink } from 'lucide-react';
import { ResourceDoc } from '../types.js';
import { getResourceFileUrl } from '../services/api.js';

interface QrShareModalProps {
  resource: ResourceDoc | null;
  onClose: () => void;
}

export const QrShareModal: React.FC<QrShareModalProps> = ({ resource, onClose }) => {
  const [copied, setCopied] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  if (!resource) return null;

  const relativeUrl = getResourceFileUrl(resource, 'view');
  const shareUrl = relativeUrl.startsWith('http')
    ? relativeUrl
    : `${window.location.origin}${relativeUrl.startsWith('/') ? '' : '/'}${relativeUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    const slug = (resource.subjectCode || resource.branch || 'pyq')
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');
    link.download = `academiapyq-${slug}-qr.png`;
    link.click();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/65 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 48, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl border border-sky-100 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-[#F8FAFC] max-h-[88vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
        >
          <div className="md:hidden flex justify-center pt-2.5 pb-0.5">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
          </div>
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md px-5 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-[#22D3EE] border border-indigo-100 dark:border-[#22D3EE]/35 flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold truncate">Share Resource QR</h2>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">
                  Scan or copy link for WhatsApp study groups
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR Share Modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 flex flex-col items-center text-center space-y-4">
            <div className="space-y-1 max-w-full">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#22D3EE] border border-indigo-200 dark:border-[#22D3EE]/40">
                  {resource.branch || 'CSE'}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#111827] text-slate-700 dark:text-[#CBD5E1] border border-slate-200 dark:border-[#334155]">
                  Sem {resource.semester}
                </span>
                {resource.subjectCode && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#111827] text-slate-700 dark:text-[#22D3EE]">
                    {resource.subjectCode}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold line-clamp-2 pt-1">{resource.title}</h3>
            </div>

            {/* High-Contrast QR Box */}
            <div
              ref={qrWrapperRef}
              className="p-4 rounded-2xl bg-white border-2 border-indigo-100 dark:border-[#22D3EE]/50 shadow-md"
            >
              <QRCodeCanvas
                value={shareUrl}
                size={188}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                level="M"
                includeMargin={false}
              />
            </div>

            {/* Toast / Link Bar */}
            <div className="w-full flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155]">
              <span className="flex-1 text-[11px] font-mono text-slate-600 dark:text-[#CBD5E1] truncate text-left px-1">
                {shareUrl}
              </span>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-[#22D3EE] transition"
                title="Open Link"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {copied && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/40 text-xs font-semibold">
                <Check className="w-3.5 h-3.5" />
                <span>Link copied to clipboard!</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="w-full grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] text-white hover:opacity-95 transition shadow-sm cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#84CC16] text-[#0F172A] hover:brightness-105 transition shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download QR</span>
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
