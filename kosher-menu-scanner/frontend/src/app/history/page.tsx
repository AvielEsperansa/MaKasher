'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Trash2, Globe2, Sparkles, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { ScanHistoryItem, AnalyzedDish } from '@/types/menu';
import { SmartMenuView } from '@/components/SmartMenuView';
import { WaiterModal } from '@/components/WaiterModal';

export default function HistoryPage() {
  const [historyItems, setHistoryItems] = useState<ScanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedScan, setSelectedScan] = useState<ScanHistoryItem | null>(null);
  const [selectedWaiterDish, setSelectedWaiterDish] = useState<AnalyzedDish | null>(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    // 1. Always load local history first (works offline, guest mode, and instantly)
    let localItems: ScanHistoryItem[] = [];
    try {
      const savedStr = typeof window !== 'undefined' ? localStorage.getItem('kosherlens_scan_history') : null;
      if (savedStr) {
        localItems = JSON.parse(savedStr);
      }
    } catch (e) {
      console.warn('Failed to parse local history:', e);
    }

    // 2. If authenticated, fetch server history from Supabase and merge
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      let token = 'guest';
      try {
        const { getAccessToken } = await import('@/lib/supabase');
        token = await getAccessToken();
      } catch {
        token = 'guest';
      }

      if (token && token !== 'guest') {
        const res = await fetch(`${apiUrl}/api/scans`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const serverItems: ScanHistoryItem[] = await res.json();
          // Merge deduplicating by ID
          const itemMap = new Map<string, ScanHistoryItem>();
          for (const item of serverItems) itemMap.set(item.id, item);
          for (const item of localItems) {
            if (!itemMap.has(item.id)) itemMap.set(item.id, item);
          }
          const merged = Array.from(itemMap.values()).sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
          setHistoryItems(merged);
          setLoading(false);
          return;
        }
      }
    } catch (err: any) {
      console.warn('Server history fetch notice:', err);
    }

    // Default to local items if not authenticated or offline
    setHistoryItems(localItems);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('האם למחוק סריקה זו מההיסטוריה?')) return;

    // 1. Remove from UI state
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    if (selectedScan?.id === id) {
      setSelectedScan(null);
    }

    // 2. Remove from localStorage
    try {
      const savedStr = typeof window !== 'undefined' ? localStorage.getItem('kosherlens_scan_history') : null;
      if (savedStr) {
        const parsed: ScanHistoryItem[] = JSON.parse(savedStr);
        const filtered = parsed.filter((item) => item.id !== id);
        localStorage.setItem('kosherlens_scan_history', JSON.stringify(filtered));
      }
    } catch (err) {
      console.warn('Failed to delete from localStorage:', err);
    }

    // 3. Remove from Supabase server if authenticated
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const { getAccessToken } = await import('@/lib/supabase');
      const token = await getAccessToken();

      if (token && token !== 'guest') {
        await fetch(`${apiUrl}/api/scans/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (err) {
      console.error('Delete error on server:', err);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('he-IL', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-emerald-700 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>חזרה לסורק</span>
        </Link>

        <h1 className="font-extrabold text-base text-slate-800">
          היסטוריית סריקות
        </h1>

        <div className="w-16 text-left text-xs font-semibold text-emerald-700">
          {historyItems.length} סריקות
        </div>
      </header>

      <main className="flex-1 px-4 py-4 space-y-4">
        {selectedScan ? (
          <div className="space-y-4">
            <button
              onClick={() => setSelectedScan(null)}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזור לרשימת הסריקות</span>
            </button>

            <SmartMenuView
              analysis={selectedScan.analysis_result}
              onOpenWaiterModal={(dish) => setSelectedWaiterDish(dish)}
              onNewScan={() => setSelectedScan(null)}
            />
          </div>
        ) : loading ? (
          <div className="space-y-3 py-8 text-center text-slate-400">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs">טוען סריקות קודמות...</p>
          </div>
        ) : historyItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl">
              📖
            </div>
            <h3 className="font-bold text-slate-800 text-sm">
              עדיין אין סריקות בהיסטוריה
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              לאחר שתסרוק תפריט באמצעות המצלמה, התוצאות והמנות יישמרו כאן באופן אוטומטי לעיון חוזר.
            </p>
            <Link
              href="/"
              className="inline-block mt-2 py-2.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition-all"
            >
              סרוק תפריט עכשיו
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {historyItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedScan(item)}
                className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <Globe2 className="w-3 h-3" />
                    <span>{item.detected_language || 'תפריט'}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDate(item.created_at)}</span>
                    </span>

                    <button
                      onClick={(e) => handleDelete(item.id, e)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="מחק סריקה"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    {item.restaurant_type_hebrew || 'תפריט מסעדה'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {item.dishes_count} מנות נותחו • רמת כשרות:{' '}
                    {item.dietary_level_used === 'PESCATARIAN_KOSHER_FISH'
                      ? 'דגים וצמחוני'
                      : item.dietary_level_used === 'KOSHER_STYLE'
                      ? 'מפריד בשר וחלב'
                      : 'צמחוני מוקפד'}
                  </p>
                </div>

                {/* Status distribution bar */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    🟢 {item.summary_stats.safeCount} בטוח
                  </span>
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                    🟡 {item.summary_stats.modifiableCount} בירור
                  </span>
                  <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                    🔴 {item.summary_stats.notSuitableCount} לא מתאים
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Waiter modal if viewing old scan */}
      {selectedWaiterDish && (
        <WaiterModal
          dish={selectedWaiterDish}
          detectedLanguage={selectedScan?.detected_language || 'איטלקית 🇮🇹'}
          onClose={() => setSelectedWaiterDish(null)}
        />
      )}
    </>
  );
}
