'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/Navbar';
import { DietarySelector } from '@/components/DietarySelector';
import { CameraScanner } from '@/components/CameraScanner';
import { SmartMenuView } from '@/components/SmartMenuView';
import { WaiterModal } from '@/components/WaiterModal';
import {
  AnalyzedDish,
  DietaryLevel,
  MenuAnalysisResponse,
  UserProfile,
  ScanHistoryItem,
} from '@/types/menu';

export default function HomePage() {
  const [currentLevel, setCurrentLevel] = useState<DietaryLevel>('PESCATARIAN_KOSHER_FISH');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [analysisResult, setAnalysisResult] = useState<MenuAnalysisResponse | null>(null);
  const [previewImage, setPreviewImage] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedWaiterDish, setSelectedWaiterDish] = useState<AnalyzedDish | null>(null);

  // 1. Load dietary preference and user profile on mount
  const fetchUserProfile = useCallback(async () => {
    try {
      // Check localStorage for saved dietary preference
      const savedLevel = localStorage.getItem('kosherlens_dietary_level') as DietaryLevel | null;
      if (savedLevel && ['KOSHER_STYLE', 'PESCATARIAN_KOSHER_FISH', 'STRICT_VEGETARIAN'].includes(savedLevel)) {
        setCurrentLevel(savedLevel);
      }

      // Fetch profile from backend
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      let token = 'guest';
      try {
        const { getAccessToken } = await import('@/lib/supabase');
        token = await getAccessToken();
      } catch {
        token = 'guest';
      }

      const res = await fetch(`${apiUrl}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data: UserProfile = await res.json();
        setUserProfile(data);
        if (data.dietary_level && !savedLevel) {
          setCurrentLevel(data.dietary_level);
        }
      } else {
        // Fallback default guest profile
        setUserProfile({
          id: null,
          email: null,
          dietary_level: savedLevel || 'PESCATARIAN_KOSHER_FISH',
          role: 'free',
          scans_remaining: 3,
          is_guest: true,
        });
      }
    } catch (err) {
      console.warn('Failed to fetch user profile, using guest fallback:', err);
      setUserProfile({
        id: null,
        email: null,
        dietary_level: 'PESCATARIAN_KOSHER_FISH',
        role: 'free',
        scans_remaining: 3,
        is_guest: true,
      });
    }
  }, []);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  // Handle changing dietary level
  const handleSelectLevel = async (level: DietaryLevel) => {
    setCurrentLevel(level);
    localStorage.setItem('kosherlens_dietary_level', level);

    // Update backend profile if authenticated
    if (userProfile && !userProfile.is_guest && userProfile.id) {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const { getAccessToken } = await import('@/lib/supabase');
        const token = await getAccessToken();

        await fetch(`${apiUrl}/api/profile/dietary-level`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dietary_level: level }),
        });
      } catch (err) {
        console.warn('Failed to update dietary level on server:', err);
      }
    }
  };

  // Helper to persist any scan into local history immediately
  const saveScanToHistory = useCallback((result: MenuAnalysisResponse, level: DietaryLevel) => {
    try {
      const historyItem: ScanHistoryItem = {
        id: 'scan_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        detected_language: result.detectedLanguage,
        restaurant_type_hebrew: result.restaurantTypeHebrew,
        dietary_level_used: level,
        created_at: new Date().toISOString(),
        summary_stats: result.summaryStats,
        dishes_count: result.dishes.length,
        analysis_result: result,
      };

      const existingStr = typeof window !== 'undefined' ? localStorage.getItem('kosherlens_scan_history') : null;
      const existing: ScanHistoryItem[] = existingStr ? JSON.parse(existingStr) : [];
      // Deduplicate and prepend to top
      const updated = [historyItem, ...existing.filter((item) => item.id !== historyItem.id)];
      // Keep up to 50 recent scans
      localStorage.setItem('kosherlens_scan_history', JSON.stringify(updated.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to save scan to localStorage history:', e);
    }
  }, []);

  // Handle successful AI scan
  const handleAnalysisSuccess = (result: MenuAnalysisResponse, imagePreviewUrl?: string) => {
    setAnalysisResult(result);
    setPreviewImage(imagePreviewUrl);

    // Save scan to history
    saveScanToHistory(result, currentLevel);

    // Decrement local scans count for free users
    if (userProfile && userProfile.role === 'free') {
      setUserProfile((prev) =>
        prev ? { ...prev, scans_remaining: Math.max(0, prev.scans_remaining - 1) } : null
      );
    }
  };

  // Load demo sample menu immediately
  const handleLoadDemoSample = async () => {
    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiUrl}/api/demo-sample`);
      if (!res.ok) throw new Error('Failed to load demo');
      const data: MenuAnalysisResponse = await res.json();
      setAnalysisResult(data);
      saveScanToHistory(data, currentLevel);
    } catch (err) {
      console.error('Demo sample error:', err);
      alert('שגיאה בטעינת תפריט הדוגמה.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewScan = () => {
    setAnalysisResult(null);
    setPreviewImage(undefined);
  };

  return (
    <>
      <Navbar userProfile={userProfile} onRefreshProfile={fetchUserProfile} />

      <main className="flex-1 px-4 py-4 space-y-4">
        {/* If no analysis result yet, show Scanner and Dietary Selector */}
        {!analysisResult ? (
          <>
            {/* Hero / Value Proposition Banner */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-4 text-white shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                  טסים לחו״ל?
                </span>
                <h1 className="text-base font-black tracking-tight leading-snug">
                  סורקים כל תפריט — אוכלים ברוגע 🥗
                </h1>
                <p className="text-[11px] text-emerald-100 font-medium">
                  רמזור כשרות הלכתי, איתור צירים סמויים, והסבר למלצר
                </p>
              </div>
              <div className="text-3xl pr-2">✈️</div>
            </div>

            {/* Dietary Observance Level Selector */}
            <DietarySelector
              currentLevel={currentLevel}
              onSelectLevel={handleSelectLevel}
              disabled={isLoading}
            />

            {/* Camera / Upload CTA */}
            <CameraScanner
              currentLevel={currentLevel}
              onAnalysisSuccess={handleAnalysisSuccess}
              onLoadDemoSample={handleLoadDemoSample}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />

            {/* Feature Trust Badges */}
            <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[10px] text-slate-500 font-semibold">
              <div className="p-2 rounded-2xl bg-white border border-slate-200/60">
                <p className="text-base mb-0.5">🔍</p>
                <p>איתור ציר עוף ובקר</p>
              </div>
              <div className="p-2 rounded-2xl bg-white border border-slate-200/60">
                <p className="text-base mb-0.5">🇮🇹</p>
                <p>תרגום מכל שפה</p>
              </div>
              <div className="p-2 rounded-2xl bg-white border border-slate-200/60">
                <p className="text-base mb-0.5">🔊</p>
                <p>הקראה קולית למלצר</p>
              </div>
            </div>
          </>
        ) : (
          /* Active Smart Menu Result View */
          <SmartMenuView
            analysis={analysisResult}
            onOpenWaiterModal={(dish) => setSelectedWaiterDish(dish)}
            onNewScan={handleNewScan}
            previewImage={previewImage}
          />
        )}
      </main>

      {/* Waiter Card Modal with TTS */}
      {selectedWaiterDish && (
        <WaiterModal
          dish={selectedWaiterDish}
          detectedLanguage={analysisResult?.detectedLanguage || 'איטלקית 🇮🇹'}
          onClose={() => setSelectedWaiterDish(null)}
        />
      )}
    </>
  );
}
