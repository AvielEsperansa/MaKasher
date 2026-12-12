'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Layers,
  Search,
  RotateCcw,
  Utensils,
  Globe2,
} from 'lucide-react';
import { AnalyzedDish, DietaryStatus, MenuAnalysisResponse } from '@/types/menu';
import { DishCard } from './DishCard';

interface SmartMenuViewProps {
  analysis: MenuAnalysisResponse;
  onOpenWaiterModal: (dish: AnalyzedDish) => void;
  onNewScan: () => void;
  previewImage?: string;
}

type TabFilter = 'SAFE' | 'MODIFIABLE' | 'NOT_SUITABLE' | 'ALL';

export const SmartMenuView: React.FC<SmartMenuViewProps> = ({
  analysis,
  onOpenWaiterModal,
  onNewScan,
  previewImage,
}) => {
  // Default active tab is 'SAFE' as specified
  const [activeTab, setActiveTab] = useState<TabFilter>('SAFE');
  const [searchQuery, setSearchQuery] = useState('');

  const { detectedLanguage, restaurantTypeHebrew, summaryStats, dishes } = analysis;

  // Filter dishes based on active tab and search query
  const filteredDishes = useMemo(() => {
    return dishes.filter((dish) => {
      // Tab filter
      if (activeTab !== 'ALL' && dish.status !== activeTab) {
        return false;
      }
      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = dish.hebrewName.toLowerCase().includes(q);
        const matchesOriginal = dish.originalName.toLowerCase().includes(q);
        const matchesDesc = dish.hebrewDescription.toLowerCase().includes(q);
        const matchesCategory = dish.categoryHebrew.toLowerCase().includes(q);
        return matchesName || matchesOriginal || matchesDesc || matchesCategory;
      }
      return true;
    });
  }, [dishes, activeTab, searchQuery]);

  // Group filtered dishes by categoryHebrew
  const groupedCategories = useMemo(() => {
    const groups: Record<string, AnalyzedDish[]> = {};
    for (const dish of filteredDishes) {
      const cat = dish.categoryHebrew || 'מנות נוספות';
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(dish);
    }
    return groups;
  }, [filteredDishes]);

  const categories = Object.keys(groupedCategories);

  return (
    <div className="w-full space-y-4 pb-12">
      {/* Restaurant Overview Card */}
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-900 to-teal-950 text-white rounded-3xl p-5 shadow-lg border border-emerald-700/40 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-200 backdrop-blur-md border border-white/10">
              <Globe2 className="w-3.5 h-3.5" />
              <span>{detectedLanguage}</span>
            </span>

            <button
              onClick={onNewScan}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700/80 hover:bg-emerald-600 text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>סריקה חדשה</span>
            </button>
          </div>

          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {restaurantTypeHebrew}
            </h2>
            <p className="text-xs text-emerald-200/90 mt-0.5">
              נותחו בהצלחה {dishes.length} מנות מהתפריט
            </p>
          </div>

          {/* Quick Stat Pill Indicators */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div
              onClick={() => setActiveTab('SAFE')}
              className={`p-2.5 rounded-2xl cursor-pointer transition-all text-center ${
                activeTab === 'SAFE'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30 ring-2 ring-white/50'
                  : 'bg-white/10 hover:bg-white/15 text-emerald-100'
              }`}
            >
              <p className="text-lg font-black">{summaryStats.safeCount}</p>
              <p className="text-[10px] font-bold">🟢 בטוח</p>
            </div>

            <div
              onClick={() => setActiveTab('MODIFIABLE')}
              className={`p-2.5 rounded-2xl cursor-pointer transition-all text-center ${
                activeTab === 'MODIFIABLE'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30 ring-2 ring-white/50'
                  : 'bg-white/10 hover:bg-white/15 text-amber-200'
              }`}
            >
              <p className="text-lg font-black">{summaryStats.modifiableCount}</p>
              <p className="text-[10px] font-bold">🟡 בירור</p>
            </div>

            <div
              onClick={() => setActiveTab('NOT_SUITABLE')}
              className={`p-2.5 rounded-2xl cursor-pointer transition-all text-center ${
                activeTab === 'NOT_SUITABLE'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 ring-2 ring-white/50'
                  : 'bg-white/10 hover:bg-white/15 text-rose-200'
              }`}
            >
              <p className="text-lg font-black">{summaryStats.notSuitableCount}</p>
              <p className="text-[10px] font-bold">🔴 לא מתאים</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="חפש מנה, מרכיב, דג, פסטה..."
          className="w-full bg-white rounded-2xl pr-10 pl-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/40 shadow-2xs"
        />
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
      </div>

      {/* Traffic Light Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-2xl">
        <button
          onClick={() => setActiveTab('SAFE')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'SAFE'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🟢 בטוח ({summaryStats.safeCount})
        </button>

        <button
          onClick={() => setActiveTab('MODIFIABLE')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'MODIFIABLE'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🟡 לשינוי ({summaryStats.modifiableCount})
        </button>

        <button
          onClick={() => setActiveTab('NOT_SUITABLE')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'NOT_SUITABLE'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🔴 אסור ({summaryStats.notSuitableCount})
        </button>

        <button
          onClick={() => setActiveTab('ALL')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'ALL'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          הכל
        </button>
      </div>

      {/* Grouped Dishes Content */}
      {categories.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center space-y-2 border border-slate-200">
          <Utensils className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700">לא נמצאו מנות בסינון זה</p>
          <p className="text-xs text-slate-400">
            נסה לבחור לשונית אחרת ברמזור או לנקות את שורת החיפוש.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((category) => (
            <div key={category} className="space-y-3">
              {/* Category Header */}
              <div className="flex items-center gap-2 px-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
                  {category}
                </h3>
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  {groupedCategories[category].length}
                </span>
              </div>

              {/* Category Dishes List */}
              <div className="space-y-3">
                {groupedCategories[category].map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    onOpenWaiterModal={onOpenWaiterModal}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
