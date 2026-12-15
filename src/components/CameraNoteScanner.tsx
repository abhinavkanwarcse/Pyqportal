import React, { useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Camera, FileCheck2, Loader2, Plus, Trash2, Download, Sparkles } from 'lucide-react';

interface ScannedPage {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
}

interface CameraNoteScannerProps {
  onPdfGenerated: (file: File) => void;
}

/**
 * Enhances a captured notebook page image on an offscreen <canvas>
 * using grayscale luminance + high-contrast document stretching.
 */
async function enhancePageToDataUrl(file: File): Promise<ScannedPage> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.drawImage(bitmap, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // High-contrast document enhancement (luminance + contrast boost)
  const contrast = 1.45;
  const intercept = 128 * (1 - contrast);
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    let enhanced = lum * contrast + intercept + 12;
    if (enhanced > 235) enhanced = 255;
    if (enhanced < 20) enhanced = 0;
    const clamped = Math.max(0, Math.min(255, enhanced));
    data[i] = clamped;
    data[i + 1] = clamped;
    data[i + 2] = clamped;
  }

  ctx.putImageData(imageData, 0, 0);
  bitmap.close?.();

  return {
    id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dataUrl: canvas.toDataURL('image/jpeg', 0.86),
    width,
    height,
  };
}

export const CameraNoteScanner: React.FC<CameraNoteScannerProps> = ({ onPdfGenerated }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [processing, setProcessing] = useState(false);
  const [lastPdfFile, setLastPdfFile] = useState<File | null>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProcessing(true);
    try {
      const enhancedList: ScannedPage[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const page = await enhancePageToDataUrl(file);
        enhancedList.push(page);
      }
      if (enhancedList.length > 0) {
        setPages((prev) => [...prev, ...enhancedList]);
        setLastPdfFile(null);
      }
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const buildPdfFile = (): File | null => {
    if (pages.length === 0) return null;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    pages.forEach((p, idx) => {
      if (idx > 0) doc.addPage();
      const ratio = Math.min((pageW - 12) / p.width, (pageH - 12) / p.height);
      const drawW = p.width * ratio;
      const drawH = p.height * ratio;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;
      doc.addImage(p.dataUrl, 'JPEG', x, y, drawW, drawH);
    });

    const blob = doc.output('blob');
    const fileName = `scanned-notes-${new Date().toISOString().slice(0, 10)}.pdf`;
    return new File([blob], fileName, { type: 'application/pdf' });
  };

  const handleMergeAndAttach = () => {
    const file = buildPdfFile();
    if (!file) return;
    setLastPdfFile(file);
    onPdfGenerated(file);
  };

  const handleDownloadPdf = () => {
    const file = lastPdfFile || buildPdfFile();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="rounded-xl border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/50 dark:bg-[#090D16] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
              Scan Notes with Camera
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
              High-contrast canvas filter + multi-page PDF merge
            </p>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {processing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : pages.length > 0 ? (
            <Plus className="w-3.5 h-3.5" />
          ) : (
            <Camera className="w-3.5 h-3.5" />
          )}
          <span>{processing ? 'Enhancing...' : pages.length > 0 ? 'Add Page' : 'Scan Pages'}</span>
        </button>
      </div>

      {pages.length > 0 && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {pages.map((p, idx) => (
              <div
                key={p.id}
                className="relative group rounded-lg overflow-hidden border border-slate-200 dark:border-white/15 bg-white aspect-[3/4]"
              >
                <img
                  src={p.dataUrl}
                  alt={`Scanned page ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold">
                  P{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPages((prev) => prev.filter((item) => item.id !== p.id));
                    setLastPdfFile(null);
                  }}
                  aria-label={`Remove page ${idx + 1}`}
                  className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleMergeAndAttach}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#84CC16] hover:brightness-105 text-[#0F172A] text-xs font-extrabold transition cursor-pointer"
            >
              {lastPdfFile ? <FileCheck2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{lastPdfFile ? 'PDF Attached to Upload!' : `Merge ${pages.length} Page(s) to PDF`}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
