'use client';

import React from 'react';
import { AlertTriangle, CheckCircle, HelpCircle, MessageSquare, XCircle } from 'lucide-react';
import { AnalyzedDish } from '@/types/menu';

interface DishCardProps {
  dish: AnalyzedDish;
  onOpenWaiterModal: (dish: AnalyzedDish) => void;
}

export const DishCard: React.FC<DishCardProps> = ({ dish, onOpenWaiterModal }) => {
  const isSafe = dish.status === 'SAFE';
  const isModifiable = dish.status === 'MODIFIABLE';
  const isNotSuitable = dish.status === 'NOT_SUITABLE';

  return (
    <div
      className={`rounded-3xl p-4 transition-all border ${
        isSafe
          ? 'bg-white border-emerald-200/80 shadow-xs hover:border-emerald-300'
          : isModifiable
          ? 'bg-amber-50/40 border-amber-200 shadow-xs hover:border-amber-300'
          : 'bg-rose-50/30 border-rose-200/80 shadow-2xs opacity-85 hover:opacity-100'
      }`}
    >
      {/* Header: Status badge & Price */}
      <div className="flex items-center justify-between gap-2 mb-2">
        {/* Traffic Light Status Badge */}
        {isSafe && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>🟢 בטוח להזמנה</span>
          </span>
        )}
        {isModifiable && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>🟡 מותנה בשינוי / בירור</span>
          </span>
        )}
        {isNotSuitable && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>🔴 לא מתאים</span>
          </span>
        )}

        {/* Price */}
        {dish.price && (
          <span className="font-mono font-bold text-sm text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg">
            {dish.price}
          </span>
        )}
      </div>

      {/* Dish Titles */}
      <div className="mb-2">
        <h4 className="font-extrabold text-base text-slate-900 leading-snug">
          {dish.hebrewName}
        </h4>
        <p className="text-xs font-medium text-slate-500 font-mono tracking-tight mt-0.5" dir="ltr">
          {dish.originalName}
        </p>
      </div>

      {/* Description */}
      <p className="text-xs text-slate-600 leading-relaxed mb-3">
        {dish.hebrewDescription}
      </p>

      {/* Status Reason */}
      <div className="text-[11px] font-medium text-slate-500 bg-white/70 rounded-xl p-2.5 border border-slate-100 mb-2.5">
        <span className="font-bold text-slate-700">סיבת הסיווג: </span>
        <span>{dish.statusReasonHebrew}</span>
      </div>

      {/* Hidden Risks Badges */}
      {dish.hiddenRisksHebrew && dish.hiddenRisksHebrew.length > 0 && (
        <div className="mb-3 space-y-1">
          <p className="text-[11px] font-bold text-slate-700">
            ⚠️ מרכיבים או צירים בסיכון:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {dish.hiddenRisksHebrew.map((risk, idx) => (
              <span
                key={idx}
                className="inline-flex items-center text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-lg"
              >
                {risk}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Modifiable Alert Box */}
      {isModifiable && dish.modificationsHebrew && (
        <div className="mb-3 p-3 bg-amber-100/70 border border-amber-300 rounded-2xl text-xs text-amber-950 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <span>איך להפוך את המנה למותרת:</span>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-900 font-medium">
            {dish.modificationsHebrew}
          </p>

          {/* Waiter Card CTA */}
          {dish.waiterMessageLocal && (
            <button
              onClick={() => onOpenWaiterModal(dish)}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>💬 הצג למלצר בשפת המקום</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
