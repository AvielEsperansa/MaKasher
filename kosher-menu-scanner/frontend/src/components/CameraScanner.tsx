'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Camera, Image as ImageIcon, Sparkles, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { compressImageToWebP, blobToDataUrl, formatFileSize } from '@/lib/imageUtils';
import { DietaryLevel, MenuAnalysisResponse } from '@/types/menu';

interface CameraScannerProps {
  currentLevel: DietaryLevel;
  onAnalysisSuccess: (result: MenuAnalysisResponse, imagePreviewUrl?: string) => void;
  onLoadDemoSample: () => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({
  currentLevel,
  onAnalysisSuccess,
  onLoadDemoSample,
  isLoading,
  setIsLoading,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const loadingSteps = [
    { title: 'קורא את התפריט ומפענח טקסט...', icon: '📸', threshold: 0 },
    { title: 'מזהה מרכיבים סמויים, צירים ורטבים...', icon: '🔍', threshold: 25 },
    { title: 'מסווג מנות ברמזור כשרות הלכתי...', icon: '🚦', threshold: 55 },
    { title: 'מתרגם ומכין כרטיסי פנייה למלצר...', icon: '💬', threshold: 80 },
  ];

  // Smooth, non-linear progress bar animation while analyzing
  useEffect(() => {
    if (!isLoading) {
      setProgress(0);
      setLoadingStepIndex(0);
      return;
    }

    setProgress(8);

    const interval = setInterval(() => {
      setProgress((prev) => {
        let increment = 1.8;
        if (prev >= 25 && prev < 55) {
          increment = 1.3;
        } else if (prev >= 55 && prev < 80) {
          increment = 0.8;
        } else if (prev >= 80 && prev < 93) {
          increment = 0.4;
        } else if (prev >= 93) {
          increment = 0.1; // Crawl near 95% until response arrives
        }

        const next = Math.min(96, prev + increment);

        // Update step based on progress thresholds
        if (next >= 80) {
          setLoadingStepIndex(3);
        } else if (next >= 55) {
          setLoadingStepIndex(2);
        } else if (next >= 25) {
          setLoadingStepIndex(1);
        } else {
          setLoadingStepIndex(0);
        }

        return next;
      });
    }, 120);

    return () => clearInterval(interval);
  }, [isLoading]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSelectedFile(file);

    try {
      // 1. Instant preview
      const preview = await blobToDataUrl(file);
      setPreviewUrl(preview);

      // 2. Compress to WebP via HTML5 Canvas
      const compressed = await compressImageToWebP(file, 1400, 0.82);
      setCompressedBlob(compressed);
    } catch (err) {
      console.error('Image compression error:', err);
      setErrorMsg('שגיאה בדחיסת התמונה, אנא נסה תמונה אחרת.');
    }
  };

  const handleScanMenu = async () => {
    if (!selectedFile && !compressedBlob) return;

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const formData = new FormData();

      // Use compressed blob if available, otherwise original file
      if (compressedBlob) {
        formData.append('file', compressedBlob, 'menu.webp');
      } else if (selectedFile) {
        formData.append('file', selectedFile);
      }

      formData.append('dietary_level_override', currentLevel);

      // Get access token from Supabase if logged in
      let authToken = 'guest';
      try {
        const { getAccessToken } = await import('@/lib/supabase');
        authToken = await getAccessToken();
      } catch {
        authToken = 'guest';
      }

      const response = await fetch(`${apiUrl}/api/analyze-menu`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || `שגיאת שרת (${response.status}). אנא נסה שוב.`
        );
      }

      const analysisResult: MenuAnalysisResponse = await response.json();

      // Jump progress to 100% and briefly pause to let user see completion
      setProgress(100);
      setLoadingStepIndex(3);

      setTimeout(() => {
        onAnalysisSuccess(analysisResult, previewUrl || undefined);
      }, 400);
    } catch (err: any) {
      console.error('Scan error:', err);
      setErrorMsg(err.message || 'אירעה שגיאה בעיבוד התפריט.');
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setSelectedFile(null);
    setCompressedBlob(null);
    setErrorMsg(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  return (
    <div className="w-full">
      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Loading State: Interactive Progress Meter */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-lg text-center space-y-5 animate-in fade-in duration-300">
          {/* Animated pulsing icon */}
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-3xl bg-emerald-400/20 animate-ping" />
            <div className="w-18 h-18 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center text-3xl shadow-xl shadow-emerald-500/30">
              <span>{loadingSteps[loadingStepIndex].icon}</span>
            </div>
          </div>

          {/* Heading and Active step */}
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-800">
              ה-AI מנתח את התפריט שלך...
            </h3>
            <p className="text-xs font-semibold text-emerald-700 h-5 transition-all duration-300">
              {loadingSteps[loadingStepIndex].title}
            </p>
          </div>

          {/* Progress Bar & Percentage Counter */}
          <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <div className="flex justify-between items-center text-xs px-0.5">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                מד התקדמות ניתוח:
              </span>
              <span className="font-black font-mono text-emerald-700 text-sm">
                {Math.round(progress)}%
              </span>
            </div>

            {/* Glowing animated progress track */}
            <div className="w-full bg-slate-200/70 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-200 shadow-inner">
              <div
                className="bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600 h-full rounded-full transition-all duration-150 ease-out relative shadow-sm"
                style={{ width: `${Math.min(100, Math.max(6, progress))}%` }}
              >
                <div className="absolute inset-0 bg-white/25 rounded-full animate-pulse" />
              </div>
            </div>
          </div>

          {/* Detailed Step-by-Step Checklist */}
          <div className="space-y-2 pt-1 border-t border-slate-100 text-right">
            {loadingSteps.map((step, idx) => {
              const isCompleted = progress > (idx + 1) * 24;
              const isCurrent = loadingStepIndex === idx && !isCompleted;

              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2.5 rounded-2xl text-xs transition-all ${
                    isCurrent
                      ? 'bg-emerald-50/90 border border-emerald-200 text-emerald-950 font-bold shadow-2xs'
                      : isCompleted
                      ? 'bg-slate-50 text-slate-700 font-medium'
                      : 'text-slate-400 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{step.icon}</span>
                    <span className="text-[11px]">{step.title}</span>
                  </div>

                  <div>
                    {isCompleted ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                        ✓
                      </span>
                    ) : isCurrent ? (
                      <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-slate-300" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400">
            ניתוח מעמיק הכולל איתור צירים ומרכיבים סמויים • עוד מספר שניות
          </p>
        </div>
      ) : previewUrl ? (
        /* Image Preview State Before Scan Confirmation */
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-md space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 max-h-72 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Menu preview"
              className="w-full h-auto max-h-72 object-contain"
            />
            <button
              onClick={handleReset}
              className="absolute top-2 left-2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-xs transition-colors cursor-pointer"
              title="בטל תמונה"
            >
              ✕
            </button>

            {/* Size pill */}
            {compressedBlob && selectedFile && (
              <div className="absolute bottom-2 right-2 bg-black/70 text-emerald-300 text-[10px] font-mono px-2 py-0.5 rounded-full backdrop-blur-xs">
                דחוס: {formatFileSize(compressedBlob.size)} (במקור {formatFileSize(selectedFile.size)})
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-700 text-xs text-right">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleReset}
              className="py-3 px-4 rounded-2xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              צלם שוב
            </button>
            <button
              onClick={handleScanMenu}
              className="py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-bold shadow-md shadow-emerald-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>נתח תפריט עכשיו</span>
            </button>
          </div>
        </div>
      ) : (
        /* Empty / Idle State */
        <div className="space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2 text-rose-700 text-xs text-right">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Primary CTA: Camera Capture */}
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="w-full relative group overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white text-center shadow-lg shadow-emerald-700/25 active:scale-[0.98] transition-all cursor-pointer border border-emerald-500/30"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform" />

            <div className="flex flex-col items-center justify-center gap-3 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner group-hover:scale-110 transition-transform">
                <Camera className="w-8 h-8 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-xl font-black tracking-tight mb-1">
                  📸 צלם תפריט עכשיו
                </h3>
                <p className="text-xs text-emerald-100 font-medium">
                  כוון את המצלמה לכל תפריט בשפה זרה
                </p>
              </div>
            </div>
          </button>

          {/* Secondary Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Gallery Upload */}
            <button
              onClick={() => galleryInputRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-slate-500" />
              <span>העלה תמונה מגלריה</span>
            </button>

            {/* Instant Demo Menu */}
            <button
              onClick={onLoadDemoSample}
              className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-amber-900 text-xs font-semibold shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>נסה תפריט דוגמה 🇮🇹</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
