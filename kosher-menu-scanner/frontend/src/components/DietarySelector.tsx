'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Info, Sparkles } from 'lucide-react';
import { DietaryLevel, DIETARY_LEVEL_CONFIGS } from '@/types/menu';

interface DietarySelectorProps {
  currentLevel: DietaryLevel;
  onSelectLevel: (level: DietaryLevel) => void;
  disabled?: boolean;
}

export const DietarySelector: React.FC<DietarySelectorProps> = ({
  currentLevel,
  onSelectLevel,
  disabled = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const activeConfig = DIETARY_LEVEL_CONFIGS[currentLevel];

  const levels: DietaryLevel[] = [
    'PESCATARIAN_KOSHER_FISH',
    'KOSHER_STYLE',
    'STRICT_VEGETARIAN',
  ];

  return (
    <div className="w-full bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 transition-all">
      {/* Header / Active selection summary */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{activeConfig.icon}</span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-800">
                רמת כשרות לסריקה:
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                {activeConfig.title}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {activeConfig.shortDesc}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          disabled={disabled}
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
          aria-label={isExpanded ? 'צמצם אפשרויות כשרות' : 'פתח אפשרויות כשרות'}
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Pill Selector */}
      <div className="grid grid-cols-3 gap-2">
        {levels.map((lvl) => {
          const cfg = DIETARY_LEVEL_CONFIGS[lvl];
          const isSelected = lvl === currentLevel;

          return (
            <button
              key={lvl}
              onClick={() => onSelectLevel(lvl)}
              disabled={disabled}
              className={`relative flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl border transition-all text-center select-none active:scale-[0.98] ${
                isSelected
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 ring-2 ring-emerald-500/20'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="text-lg mb-0.5">{cfg.icon}</span>
              <span className="text-[11px] font-bold tracking-tight leading-tight">
                {cfg.title}
              </span>
              {isSelected && (
                <span className="absolute top-1 left-1 w-3.5 h-3.5 bg-white text-emerald-700 rounded-full flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Detailed Rules Accordion */}
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 animate-in fade-in duration-200 text-right">
          <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-2xl text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>כללי הניתוח עבור {activeConfig.title}:</span>
            </div>
            <div className="text-[11px] text-slate-600 space-y-1">
              <p>
                <span className="font-semibold text-emerald-700">🟢 מותר: </span>
                {activeConfig.allowedSummary}
              </p>
              <p>
                <span className="font-semibold text-rose-600">🔴 אסור: </span>
                {activeConfig.forbiddenSummary}
              </p>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 text-center">
            💡 טיפ: ה-AI מזהה אוטומטית בישול בציר עוף/בקר, ג'לטין, וגבינות קשות עם אנזים מן החי.
          </p>
        </div>
      )}
    </div>
  );
};
