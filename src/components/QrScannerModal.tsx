import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, QrCode, Camera, ImageUp, Link2, ExternalLink } from 'lucide-react';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetectedUrl: (url: string) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  isOpen,
  onClose,
  onDetectedUrl,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    'Point your camera at an AcademiaPYQ QR code, or upload a QR image.'
  );
  const [manualUrl, setManualUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let stream: MediaStream | null = null;
    let scanTimer: number | null = null;
    let cancelled = false;

    const startScanner = async () => {
      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatusMsg('Camera access unavailable here. Upload a QR image or paste the shared link below.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => null);
        }
        setCameraActive(true);

        if (BarcodeDetectorCtor) {
          const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
          setStatusMsg('Camera active — scanning for QR code...');
          scanTimer = window.setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                onDetectedUrl(String(codes[0].rawValue));
                onClose();
              }
            } catch {
              // ignore per-frame detection errors
            }
          }, 450);
        } else {
          setStatusMsg('Camera preview ready. This browser lacks native BarcodeDetector — upload a QR image or paste link below.');
        }
      } catch {
        setStatusMsg('Camera permission denied or unavailable. Upload a QR image or paste link below.');
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      if (scanTimer) window.clearInterval(scanTimer);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      setCameraActive(false);
    };
  }, [isOpen, onClose, onDetectedUrl]);

  if (!isOpen) return null;

  const handleImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    if (!BarcodeDetectorCtor) {
      setStatusMsg('QR image decoding is not supported in this browser; please paste the link below.');
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      if (codes && codes.length > 0 && codes[0].rawValue) {
        onDetectedUrl(String(codes[0].rawValue));
        onClose();
      } else {
        setStatusMsg('No QR code detected in that image. Try another image or paste the link.');
      }
    } catch {
      setStatusMsg('Could not decode QR image. Please paste the link below.');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    onDetectedUrl(trimmed);
    setManualUrl('');
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/70 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl border border-sky-100 dark:border-white/15 shadow-2xl text-slate-900 dark:text-[#F8FAFC] max-h-[88vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
        >
          <div className="md:hidden flex justify-center pt-2.5 pb-0.5">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
          </div>

          <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md px-5 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-[#22D3EE] flex items-center justify-center">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold">Scan Shared PYQ QR</h2>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  Open shared papers instantly via camera or QR image
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR Scanner"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center border border-slate-200 dark:border-white/10">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              {!cameraActive && (
                <div className="text-center p-4 space-y-1.5 text-slate-400">
                  <Camera className="w-7 h-7 mx-auto opacity-70" />
                  <p className="text-xs">Camera scanner standby</p>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-[#CBD5E1] text-center">{statusMsg}</p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#111827] hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
            >
              <ImageUp className="w-4 h-4 text-indigo-600 dark:text-[#22D3EE]" />
              <span>Upload QR Image</span>
            </button>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="Or paste shared PYQ link..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
