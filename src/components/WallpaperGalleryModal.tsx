import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  Image as ImageIcon,
  Sparkles,
  RotateCcw,
  Monitor,
  User,
  Upload,
  Sliders,
  Coffee,
} from 'lucide-react';

export interface WallpaperPreset {
  id: string;
  name: string;
  tag: string;
  imageUrl?: string;
  gradient?: string;
  isDarkScene: boolean;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'cozy-room',
    name: 'Cozy Twilight Room',
    tag: 'Default Room',
    imageUrl: '/images/landing-room-bg.jpg',
    isDarkScene: false,
  },
  {
    id: 'bamboo-canopy',
    name: 'Emerald Bamboo',
    tag: 'Nature',
    imageUrl: '/images/nature-canopy-bg.jpg',
    isDarkScene: true,
  },
  {
    id: 'cyber-night',
    name: 'Midnight Cyber Sky',
    tag: 'Gradient',
    gradient: 'linear-gradient(135deg, #04070F 0%, #0F172A 55%, #1E1B4B 100%)',
    isDarkScene: true,
  },
  {
    id: 'morning-aurora',
    name: 'Morning Aurora',
    tag: 'Pastel',
    gradient: 'linear-gradient(135deg, #ECFCCB 0%, #E0F2FE 50%, #FAE8FF 100%)',
    isDarkScene: false,
  },
];

export type WallpaperTarget = 'page' | 'boy' | 'customize';
export type StylePreset = 'minimal' | 'cyber' | 'lofi';

export const STYLE_PRESETS: Array<{
  id: StylePreset;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'minimal',
    name: 'Clean Minimal',
    desc: 'Crisp frosted glass & balanced shadows',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)',
  },
  {
    id: 'cyber',
    name: 'Cyber Neon',
    desc: 'Electric cyan-lime neon glow & sharp borders',
    swatch: 'linear-gradient(135deg, #06b6d4 0%, #84cc16 100%)',
  },
  {
    id: 'lofi',
    name: 'Warm Lofi',
    desc: 'Cozy amber-tinted paper & soft lamp warmth',
    swatch: 'linear-gradient(135deg, #fef3c7 0%, #f59e0b 100%)',
  },
];

export interface BoyCustomizerState {
  hoodieColor: string;
  headphoneColor: string;
  drinkType: 'tea' | 'coffee' | 'matcha';
}

export const HOODIE_SWATCHES = [
  { id: 'slate', label: 'Charcoal', color: '#18181B' },
  { id: 'navy', label: 'Midnight', color: '#1E3A8A' },
  { id: 'forest', label: 'Forest', color: '#14532D' },
  { id: 'plum', label: 'Plum', color: '#581C87' },
  { id: 'crimson', label: 'Crimson', color: '#7F1D1D' },
];

export const HEADPHONE_SWATCHES = [
  { id: 'fuchsia', label: 'Fuchsia', color: '#D946EF' },
  { id: 'cyan', label: 'Cyan', color: '#06B6D4' },
  { id: 'lime', label: 'Lime', color: '#84CC16' },
  { id: 'amber', label: 'Amber', color: '#F59E0B' },
];

export const DRINK_OPTIONS: Array<{
  id: 'tea' | 'coffee' | 'matcha';
  label: string;
  color: string;
}> = [
  { id: 'tea', label: 'Hot Tea', color: '#84CC16' },
  { id: 'coffee', label: 'Espresso', color: '#92400E' },
  { id: 'matcha', label: 'Matcha', color: '#10B981' },
];

interface WallpaperGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTarget?: WallpaperTarget;
  pageWallpaperId: string;
  boyWallpaperId: string;
  customWallpaperUrl: string | null;
  wallpaperBlur: number;
  wallpaperBrightness: number;
  boyStyle: BoyCustomizerState;
  stylePreset: StylePreset;
  onSelectPageWallpaper: (id: string) => void;
  onSelectBoyWallpaper: (id: string) => void;
  onUploadCustomWallpaper: (dataUrl: string, target: 'page' | 'boy') => void;
  onChangeBlur: (blur: number) => void;
  onChangeBrightness: (brightness: number) => void;
  onChangeBoyStyle: (style: BoyCustomizerState) => void;
  onChangeStylePreset: (preset: StylePreset) => void;
  isExamMode: boolean;
}

export const WallpaperGalleryModal: React.FC<WallpaperGalleryModalProps> = ({
  isOpen,
  onClose,
  initialTarget = 'boy',
  pageWallpaperId,
  boyWallpaperId,
  customWallpaperUrl,
  wallpaperBlur,
  wallpaperBrightness,
  boyStyle,
  stylePreset,
  onSelectPageWallpaper,
  onSelectBoyWallpaper,
  onUploadCustomWallpaper,
  onChangeBlur,
  onChangeBrightness,
  onChangeBoyStyle,
  onChangeStylePreset,
  isExamMode,
}) => {
  const [activeTab, setActiveTab] = useState<WallpaperTarget>(initialTarget);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTarget);
      setUploadError(null);
    }
  }, [isOpen, initialTarget]);

  const allPresets: WallpaperPreset[] = customWallpaperUrl
    ? [
        ...WALLPAPER_PRESETS,
        {
          id: 'custom',
          name: 'My Uploaded Photo',
          tag: 'Custom Upload',
          imageUrl: customWallpaperUrl,
          isDarkScene: true,
        },
      ]
    : WALLPAPER_PRESETS;

  const isSceneTab = activeTab === 'page' || activeTab === 'boy';
  const currentId = activeTab === 'page' ? pageWallpaperId : boyWallpaperId;
  const handleSelect = activeTab === 'page' ? onSelectPageWallpaper : onSelectBoyWallpaper;
  const activePreset = allPresets.find((w) => w.id === currentId) || allPresets[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        onUploadCustomWallpaper(compressed, activeTab === 'page' ? 'page' : 'boy');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden ${
              isExamMode
                ? 'bg-[#0d0f1a]/95 border-white/15 text-[#e8eaf6]'
                : 'bg-white/95 border-slate-200 text-slate-900'
            }`}
          >
            {/* Header */}
            <div
              className={`px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 ${
                isExamMode ? 'border-white/10' : 'border-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    isExamMode
                      ? 'bg-[#a3e635]/15 text-[#a3e635] border border-[#a3e635]/35'
                      : 'bg-[#ecfccb] text-[#3f6212] border border-[#84cc16]/40'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2
                    className="text-sm sm:text-base font-bold tracking-tight"
                    style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                  >
                    Room &amp; Study Boy Studio
                  </h2>
                  <p
                    className={`text-[11px] sm:text-xs ${
                      isExamMode ? 'text-[#8b90a8]' : 'text-slate-500'
                    }`}
                  >
                    Wallpapers, custom upload, blur/dimmer &amp; boy outfit
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close wallpaper gallery"
                className={`p-2 rounded-full transition cursor-pointer ${
                  isExamMode
                    ? 'hover:bg-white/10 text-[#8b90a8] hover:text-white'
                    : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Tab Switcher */}
            <div
              className={`px-4 sm:px-6 pt-3 pb-1 grid grid-cols-3 gap-1.5 sm:gap-2 ${
                isExamMode ? 'bg-[#0b0e1c]/40' : 'bg-slate-50/50'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTab('boy')}
                className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition cursor-pointer ${
                  activeTab === 'boy'
                    ? isExamMode
                      ? 'bg-[#a3e635] text-[#0F172A] border-[#a3e635]'
                      : 'bg-[#84CC16] text-white border-[#84CC16]'
                    : isExamMode
                    ? 'bg-white/[0.04] text-[#8b90a8] border-white/10 hover:text-white'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Boy Scene</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('page')}
                className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition cursor-pointer ${
                  activeTab === 'page'
                    ? isExamMode
                      ? 'bg-[#a3e635] text-[#0F172A] border-[#a3e635]'
                      : 'bg-[#84CC16] text-white border-[#84CC16]'
                    : isExamMode
                    ? 'bg-white/[0.04] text-[#8b90a8] border-white/10 hover:text-white'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Page Wallpaper</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('customize')}
                className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition cursor-pointer ${
                  activeTab === 'customize'
                    ? isExamMode
                      ? 'bg-[#a3e635] text-[#0F172A] border-[#a3e635]'
                      : 'bg-[#84CC16] text-white border-[#84CC16]'
                    : isExamMode
                    ? 'bg-white/[0.04] text-[#8b90a8] border-white/10 hover:text-white'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Boy &amp; Style</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 space-y-4 max-h-[68vh] overflow-y-auto">
              {isSceneTab ? (
                <>
                  {/* Active Selection Banner + Custom Upload CTA */}
                  <div
                    className={`relative h-28 sm:h-32 rounded-2xl overflow-hidden border flex items-end p-3 sm:p-4 ${
                      isExamMode ? 'border-white/15' : 'border-slate-200'
                    }`}
                    style={activePreset.gradient ? { background: activePreset.gradient } : undefined}
                  >
                    {activePreset.imageUrl && (
                      <img
                        src={activePreset.imageUrl}
                        alt={activePreset.name}
                        className="absolute inset-0 w-full h-full object-cover object-center"
                        style={{
                          filter: `blur(${wallpaperBlur}px) brightness(${wallpaperBrightness}%)`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                    <div className="relative z-10 flex items-center justify-between w-full gap-2 text-white">
                      <div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#a3e635]">
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {activeTab === 'boy' ? 'Study Boy Scene' : 'Full Page Wallpaper'}
                          </span>
                        </div>
                        <div className="text-sm sm:text-base font-bold">{activePreset.name}</div>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 transition cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                      </button>
                    </div>
                  </div>

                  {uploadError && (
                    <p className="text-xs text-rose-500 font-medium">{uploadError}</p>
                  )}

                  {/* Wallpaper Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    {allPresets.map((preset) => {
                      const isSelected = preset.id === activePreset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelect(preset.id)}
                          className={`group relative rounded-xl sm:rounded-2xl overflow-hidden border text-left transition cursor-pointer ${
                            isSelected
                              ? isExamMode
                                ? 'ring-2 ring-[#a3e635] border-[#a3e635]'
                                : 'ring-2 ring-[#65a30d] border-[#65a30d]'
                              : isExamMode
                              ? 'border-white/10 hover:border-white/30'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <div
                            className="relative h-20 sm:h-24 w-full overflow-hidden"
                            style={preset.gradient ? { background: preset.gradient } : undefined}
                          >
                            {preset.imageUrl && (
                              <img
                                src={preset.imageUrl}
                                alt={preset.name}
                                loading="lazy"
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" />

                            {isSelected && (
                              <span
                                className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center shadow-md ${
                                  isExamMode
                                    ? 'bg-[#a3e635] text-[#0F172A]'
                                    : 'bg-[#84cc16] text-white'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>

                          <div
                            className={`px-2.5 py-2 ${
                              isExamMode ? 'bg-[#141828]' : 'bg-white'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{preset.name}</div>
                            <div
                              className={`text-[10px] ${
                                isExamMode ? 'text-[#8b90a8]' : 'text-slate-500'
                              }`}
                            >
                              {preset.tag}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Blur & Brightness Sliders */}
                  <div
                    className={`p-3.5 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${
                      isExamMode
                        ? 'bg-[#141828]/80 border-white/10'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <label className="space-y-1.5 block">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Background Blur</span>
                        <span className="font-mono text-[11px] opacity-75">{wallpaperBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        step={1}
                        value={wallpaperBlur}
                        onChange={(e) => onChangeBlur(Number(e.target.value))}
                        className="w-full accent-[#84CC16] cursor-pointer"
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Dimmer / Brightness</span>
                        <span className="font-mono text-[11px] opacity-75">{wallpaperBrightness}%</span>
                      </div>
                      <input
                        type="range"
                        min={40}
                        max={110}
                        step={5}
                        value={wallpaperBrightness}
                        onChange={(e) => onChangeBrightness(Number(e.target.value))}
                        className="w-full accent-[#84CC16] cursor-pointer"
                      />
                    </label>
                  </div>
                </>
              ) : (
                /* Tab 3: Study Boy Outfit & Desk Drink */
                <div className="space-y-4">
                  {/* Hoodie Color */}
                  <div
                    className={`p-3.5 rounded-2xl border space-y-2.5 ${
                      isExamMode ? 'bg-[#141828]/80 border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="text-xs font-bold">Hoodie Color</div>
                    <div className="flex flex-wrap gap-2">
                      {HOODIE_SWATCHES.map((s) => {
                        const active = boyStyle.hoodieColor === s.color;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onChangeBoyStyle({ ...boyStyle, hoodieColor: s.color })}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                              active
                                ? isExamMode
                                  ? 'border-[#a3e635] bg-[#a3e635]/15 text-[#a3e635]'
                                  : 'border-[#65a30d] bg-[#ecfccb] text-[#365314]'
                                : isExamMode
                                ? 'border-white/10 bg-white/[0.04] text-[#CBD5E1]'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/40"
                              style={{ backgroundColor: s.color }}
                            />
                            <span>{s.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Headphones Glow & Desk Drink */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        isExamMode ? 'bg-[#141828]/80 border-white/10' : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className="text-xs font-bold">Headphone Neon Accent</div>
                      <div className="flex flex-wrap gap-2">
                        {HEADPHONE_SWATCHES.map((s) => {
                          const active = boyStyle.headphoneColor === s.color;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                onChangeBoyStyle({ ...boyStyle, headphoneColor: s.color })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                active
                                  ? isExamMode
                                    ? 'border-[#a3e635] bg-[#a3e635]/15 text-[#a3e635]'
                                    : 'border-[#65a30d] bg-[#ecfccb] text-[#365314]'
                                  : isExamMode
                                  ? 'border-white/10 bg-white/[0.04] text-[#CBD5E1]'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: s.color }}
                              />
                              <span>{s.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        isExamMode ? 'bg-[#141828]/80 border-white/10' : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <Coffee className="w-3.5 h-3.5 text-[#84CC16]" />
                        <span>Desk Drink</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {DRINK_OPTIONS.map((d) => {
                          const active = boyStyle.drinkType === d.id;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => onChangeBoyStyle({ ...boyStyle, drinkType: d.id })}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                active
                                  ? isExamMode
                                    ? 'border-[#a3e635] bg-[#a3e635]/15 text-[#a3e635]'
                                    : 'border-[#65a30d] bg-[#ecfccb] text-[#365314]'
                                  : isExamMode
                                  ? 'border-white/10 bg-white/[0.04] text-[#CBD5E1]'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: d.color }}
                              />
                              <span>{d.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Page Style Preset Selector */}
                  <div
                    className={`p-3.5 rounded-2xl border space-y-2.5 ${
                      isExamMode ? 'bg-[#141828]/80 border-white/10' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="text-xs font-bold">Landing Page Style Preset</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {STYLE_PRESETS.map((preset) => {
                        const active = stylePreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onChangeStylePreset(preset.id)}
                            className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                              active
                                ? isExamMode
                                  ? 'border-[#a3e635] bg-[#a3e635]/15'
                                  : 'border-[#65a30d] bg-[#ecfccb]/70'
                                : isExamMode
                                ? 'border-white/10 bg-white/[0.04] hover:border-white/25'
                                : 'border-slate-200 bg-white hover:border-slate-400'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-lg shrink-0 mt-0.5 border border-black/10"
                              style={{ background: preset.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{preset.name}</div>
                              <div
                                className={`text-[10px] leading-tight mt-0.5 ${
                                  isExamMode ? 'text-[#8b90a8]' : 'text-slate-500'
                                }`}
                              >
                                {preset.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-3 ${
                isExamMode ? 'border-white/10 bg-[#0b0e1c]/60' : 'border-slate-100 bg-slate-50/70'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'boy') {
                    onSelectBoyWallpaper('cozy-room');
                  } else if (activeTab === 'page') {
                    onSelectPageWallpaper('cozy-room');
                    onChangeBlur(0);
                    onChangeBrightness(100);
                  } else {
                    onChangeBoyStyle({
                      hoodieColor: '#18181B',
                      headphoneColor: '#D946EF',
                      drinkType: 'tea',
                    });
                    onChangeStylePreset('minimal');
                  }
                }}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  isExamMode
                    ? 'text-[#8b90a8] hover:text-white hover:bg-white/10'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {activeTab === 'boy'
                    ? 'Reset Boy Scene'
                    : activeTab === 'page'
                    ? 'Reset Page Wallpaper'
                    : 'Reset Boy & Style'}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#a3e635] text-[#0F172A] hover:brightness-105'
                    : 'bg-[#84CC16] text-white hover:brightness-105'
                }`}
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
