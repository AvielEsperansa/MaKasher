export type DietaryLevel =
  | 'KOSHER_STYLE'
  | 'PESCATARIAN_KOSHER_FISH'
  | 'STRICT_VEGETARIAN';

export type DietaryStatus = 'SAFE' | 'MODIFIABLE' | 'NOT_SUITABLE';

export interface AnalyzedDish {
  id: string;
  categoryHebrew: string;
  originalName: string;
  hebrewName: string;
  price?: string | null;
  hebrewDescription: string;
  status: DietaryStatus;
  statusReasonHebrew: string;
  hiddenRisksHebrew: string[];
  modificationsHebrew?: string | null;
  waiterMessageLocal?: string | null;
}

export interface SummaryStats {
  safeCount: number;
  modifiableCount: number;
  notSuitableCount: number;
}

export interface MenuAnalysisResponse {
  detectedLanguage: string;
  restaurantTypeHebrew: string;
  summaryStats: SummaryStats;
  dishes: AnalyzedDish[];
}

export interface UserProfile {
  id?: string | null;
  email?: string | null;
  dietary_level: DietaryLevel;
  role: 'free' | 'pro' | 'admin';
  scans_remaining: number;
  is_guest: boolean;
}

export interface ScanHistoryItem {
  id: string;
  detected_language?: string | null;
  restaurant_type_hebrew?: string | null;
  dietary_level_used: DietaryLevel;
  created_at: string;
  summary_stats: SummaryStats;
  dishes_count: number;
  analysis_result: MenuAnalysisResponse;
}

export interface DietaryLevelOption {
  id: DietaryLevel;
  title: string;
  icon: string;
  badge: string;
  shortDesc: string;
  allowedSummary: string;
  forbiddenSummary: string;
}

export const DIETARY_LEVEL_CONFIGS: Record<DietaryLevel, DietaryLevelOption> = {
  KOSHER_STYLE: {
    id: 'KOSHER_STYLE',
    title: 'מפריד בשר וחלב',
    badge: 'ללא טרפות',
    icon: '🥩',
    shortDesc: 'בשר כשר ללא ערבוב עם חלב, ללא חזיר וללא שרצים',
    allowedSummary: 'בקר, עוף, דגים כשרים, מוצרי חלב (בנפרד)',
    forbiddenSummary: 'חזיר, שרצים, דגים טרפים, ערבוב בשר וחלב',
  },
  PESCATARIAN_KOSHER_FISH: {
    id: 'PESCATARIAN_KOSHER_FISH',
    title: 'דגים כשרים וצמחוני',
    badge: 'הפופולרי ביותר למטיילים',
    icon: '🐟',
    shortDesc: 'ללא בשר ועוף, דגים עם סנפיר וקשקשת וצמחוני',
    allowedSummary: 'סלמון, לברק, טונה, דניס, חלבי, ביצים, צמחי',
    forbiddenSummary: 'כל בשר/עוף, שומן מן החי, ציר עוף/בקר, פירות ים',
  },
  STRICT_VEGETARIAN: {
    id: 'STRICT_VEGETARIAN',
    title: 'צמחוני מוקפד',
    badge: 'הקפדה מלאה',
    icon: '🌱',
    shortDesc: 'ללא בשר, עוף, דגים, ג׳לטין או אנזים מן החי',
    allowedSummary: 'ירקות, קטניות, ביצים, גבינות ללא אנזים מן החי',
    forbiddenSummary: 'בשר, דגים (כולל אנשובי ברוטב), ג׳לטין, פרמזן מסורתי',
  },
};
