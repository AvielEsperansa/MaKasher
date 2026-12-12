'use client';

import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Copy, Check, X, Globe, MessageSquare } from 'lucide-react';
import { AnalyzedDish } from '@/types/menu';

interface WaiterModalProps {
  dish: AnalyzedDish | null;
  detectedLanguage: string;
  onClose: () => void;
}

export const WaiterModal: React.FC<WaiterModalProps> = ({
  dish,
  detectedLanguage,
  onClose,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Stop any ongoing speech when modal unmounts or dish changes
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [dish]);

  if (!dish || !dish.waiterMessageLocal) return null;

  // Determine speech synthesis language code from detectedLanguage string
  const getSpeechLangCode = (langStr: string): string => {
    const l = langStr.toLowerCase();
    if (l.includes('איטלקית') || l.includes('ita') || l.includes('ital')) return 'it-IT';
    if (l.includes('צרפתית') || l.includes('french') || l.includes('fr')) return 'fr-FR';
    if (l.includes('ספרדית') || l.includes('span') || l.includes('es')) return 'es-ES';
    if (l.includes('גרמנית') || l.includes('german') || l.includes('de')) return 'de-DE';
    if (l.includes('יפנית') || l.includes('japan') || l.includes('ja')) return 'ja-JP';
    if (l.includes('יוונית') || l.includes('greek') || l.includes('el')) return 'el-GR';
    return 'en-US';
  };

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('השמעת קול אינה נתמכת בדפדפן זה.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean text to speak (speak the primary foreign language part)
    const textToSpeak = dish.waiterMessageLocal?.split('/')[0] || dish.waiterMessageLocal || '';
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = getSpeechLangCode(detectedLanguage);
    utterance.rate = 0.9; // Slightly slower for clarity

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = () => {
    if (!dish.waiterMessageLocal) return;
    navigator.clipboard.writeText(dish.waiterMessageLocal);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in slide-in-from-bottom-6 duration-300"
        onClick={(e) => e.stopPropagation()}
        dir="ltr" // English/foreign language card facing the waiter
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center text-sm font-bold">
              👨‍🍳
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                Card for the Waiter / Chef
              </h3>
              <p className="text-[11px] text-slate-500">
                Please show this directly to your server
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dish Name */}
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <p className="text-xs uppercase font-semibold tracking-wider text-slate-400">
            Selected Dish
          </p>
          <p className="text-base font-extrabold text-slate-800">
            {dish.originalName}
          </p>
          <p className="text-xs text-emerald-700 font-medium" dir="rtl">
            ({dish.hebrewName})
          </p>
        </div>

        {/* Large Waiter Message Box (High Contrast) */}
        <div className="bg-amber-50/70 border-2 border-amber-300 rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-amber-900 text-xs font-bold">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-4 h-4 text-amber-700" />
              Special Dietary / Preparation Request:
            </span>
            <span className="text-[11px] font-medium bg-amber-200/80 px-2 py-0.5 rounded-full">
              {detectedLanguage}
            </span>
          </div>

          <p className="text-lg font-bold text-slate-900 leading-relaxed tracking-normal select-all">
            &ldquo;{dish.waiterMessageLocal}&rdquo;
          </p>
        </div>

        {/* Hebrew Diner instructions */}
        {dish.modificationsHebrew && (
          <div className="bg-slate-50 rounded-xl p-3 text-right" dir="rtl">
            <p className="text-xs font-bold text-slate-700 mb-0.5">
              💡 הנחיה בעברית עבורך:
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {dish.modificationsHebrew}
            </p>
          </div>
        )}

        {/* Actions Bar */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {/* TTS Button */}
          <button
            onClick={handleSpeak}
            className={`py-3 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
              isSpeaking
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25 animate-pulse'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/25'
            }`}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="w-4 h-4" />
                <span>עצור השמעה</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>🔊 השמע למלצר</span>
              </>
            )}
          </button>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="py-3 px-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">הועתק ללוח!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>העתק טקסט</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
