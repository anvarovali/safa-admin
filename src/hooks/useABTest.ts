import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

// --- Survey label maps (Uzbek -> English) ---

export const Q1_LABELS: Record<string, string> = {
  ayollar_kiyimi: "Women's Clothing",
  erkaklar_kiyimi: "Men's Clothing",
  bolalar_kiyimi: "Children's Clothing",
  hammasi: 'All Types',
  boshqa: 'Other',
};

export const Q2_LABELS: Record<string, string> = {
  telefon_ozim: 'Phone (Self)',
  fotograf: 'Professional Photographer',
  internetdan: 'From Internet',
  suratim_yoq: 'No Photos',
};

export const Q3_LABELS: Record<string, string> = {
  qimmat: 'Too Expensive',
  uzoq_vaqt: 'Takes Too Long',
  sifat_yetarli_emas: 'Quality Not Enough',
  model_topish_qiyin: 'Hard to Find Models',
};

// --- Types ---

export type ABTimeRange = '7d' | '30d' | '90d' | 'all';

export interface VariantMetrics {
  variant: string;
  visitors: number;
  submitted: number;
  approved: number;
  conversionRate: number;
  revenue: number;
}

export interface SignificanceResult {
  zScore: number;
  pValue: number;
  confidence: string;       // e.g. "99%", "95%", "90%", "Not significant"
  isSignificant: boolean;
  winner: string | null;     // 'A' or 'B' or null
  lift: number | null;       // percentage lift e.g. 12.5
  liftDisplay: string;       // "+12.5%" or "N/A"
}

export interface SurveyDistribution {
  key: string;
  label: string;
  count: number;
  conversionRate: number;
  converted: number;
  respondents: number;
}

export interface Q4Entry {
  answer: string;
  count: number;
}

export interface SurveySummary {
  q1: SurveyDistribution[];
  q2: SurveyDistribution[];
  q3: SurveyDistribution[];
  q4: Q4Entry[];
  responseRate: number;
  totalResponses: number;
  variantBVisitors: number;
}

export interface ABTestData {
  variants: VariantMetrics[];
  significance: SignificanceResult | null;
  survey: SurveySummary;
}

// --- Statistics helpers ---

/**
 * Compute the CDF of the standard normal distribution using
 * Abramowitz & Stegun approximation (formula 26.2.17).
 */
function normalCDF(z: number): number {
  if (z < -8) return 0;
  if (z > 8) return 1;

  const isNeg = z < 0;
  const x = isNeg ? -z : z;

  const b1 = 0.319381530;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const p = 0.2316419;

  const t = 1.0 / (1.0 + p * x);
  const phi = Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  const y = 1 - phi * (b1 * t + b2 * t * t + b3 * Math.pow(t, 3) + b4 * Math.pow(t, 4) + b5 * Math.pow(t, 5));

  return isNeg ? 1 - y : y;
}

/**
 * Two-proportion z-test for A vs B conversion rates.
 * Returns significance result with confidence level, winner, and lift.
 */
export function calculateSignificance(a: VariantMetrics, b: VariantMetrics): SignificanceResult {
  const n1 = a.visitors;
  const n2 = b.visitors;
  const x1 = a.approved;
  const x2 = b.approved;

  // Guard: need at least 1 visitor in each group
  if (n1 === 0 || n2 === 0) {
    return {
      zScore: 0,
      pValue: 1,
      confidence: 'Not significant',
      isSignificant: false,
      winner: null,
      lift: null,
      liftDisplay: 'N/A',
    };
  }

  const p1 = x1 / n1;
  const p2 = x2 / n2;

  // Pooled proportion
  const pPool = (x1 + x2) / (n1 + n2);

  // Guard: if pooled proportion is 0 or 1, can't compute z
  if (pPool === 0 || pPool === 1) {
    return {
      zScore: 0,
      pValue: 1,
      confidence: 'Not significant',
      isSignificant: false,
      winner: null,
      lift: null,
      liftDisplay: 'N/A',
    };
  }

  const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));

  // Guard: se of zero
  if (se === 0) {
    return {
      zScore: 0,
      pValue: 1,
      confidence: 'Not significant',
      isSignificant: false,
      winner: null,
      lift: null,
      liftDisplay: 'N/A',
    };
  }

  const zScore = (p1 - p2) / se;

  // Two-tailed p-value
  const pValue = 2 * (1 - normalCDF(Math.abs(zScore)));

  // Confidence thresholds
  let confidence: string;
  let isSignificant: boolean;
  if (pValue <= 0.01) {
    confidence = '99%';
    isSignificant = true;
  } else if (pValue <= 0.05) {
    confidence = '95%';
    isSignificant = true;
  } else if (pValue <= 0.10) {
    confidence = '90%';
    isSignificant = true;
  } else {
    confidence = 'Not significant';
    isSignificant = false;
  }

  // Winner and lift
  let winner: string | null = null;
  let lift: number | null = null;
  let liftDisplay = 'N/A';

  if (p1 !== p2) {
    const loserRate = p1 > p2 ? p2 : p1;
    winner = p1 > p2 ? 'A' : 'B';

    if (loserRate > 0) {
      const winnerRate = p1 > p2 ? p1 : p2;
      lift = ((winnerRate - loserRate) / loserRate) * 100;
      liftDisplay = `+${lift.toFixed(1)}%`;
    } else {
      lift = null;
      liftDisplay = 'N/A';
    }
  }

  return { zScore, pValue, confidence, isSignificant, winner, lift, liftDisplay };
}

// --- Data fetching helpers ---

const PRICE_UZS = 99_000;

function getStartDate(timeRange: ABTimeRange): string | null {
  if (timeRange === 'all') return null;
  const now = new Date();
  const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  now.setDate(now.getDate() - days);
  return now.toISOString();
}

// --- Hook ---

export const useABTest = (timeRange: ABTimeRange) => {
  const [data, setData] = useState<ABTestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Store raw survey rows for CSV export
  const [rawSurveys, setRawSurveys] = useState<Array<{
    attribution_id: string;
    q1_clothing_type: string | null;
    q2_photo_method: string | null;
    q3_photo_pain: string | null;
    q4_sales_channels: string | null;
    created_at: string;
  }>>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const startDate = getStartDate(timeRange);

      // Fetch attribution_logs, payments, and survey_responses in parallel
      let logsQuery = supabase
        .from('attribution_logs')
        .select('id, variant, created_at');
      if (startDate) logsQuery = logsQuery.gte('created_at', startDate);

      const paymentsQuery = supabase
        .from('payments')
        .select('id, attribution_log_id, status');

      let surveyQuery = supabase
        .from('survey_responses')
        .select('id, attribution_id, q1_clothing_type, q2_photo_method, q3_photo_pain, q4_sales_channels, created_at');
      if (startDate) surveyQuery = surveyQuery.gte('created_at', startDate);

      const [logsResult, paymentsResult, surveyResult] = await Promise.all([
        logsQuery,
        paymentsQuery,
        surveyQuery,
      ]);

      if (logsResult.error) throw logsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;
      if (surveyResult.error) throw surveyResult.error;

      const logs = logsResult.data || [];
      const payments = paymentsResult.data || [];
      const surveys = surveyResult.data || [];

      setRawSurveys(surveys);

      // Build a set of log IDs in this time range
      const logIdSet = new Set(logs.map((l) => l.id));

      // Filter payments to those linked to logs in this time range
      const filteredPayments = payments.filter(
        (p) => p.attribution_log_id && logIdSet.has(p.attribution_log_id)
      );

      // Build map: logId -> payments
      const paymentsByLogId = new Map<string, typeof filteredPayments>();
      for (const p of filteredPayments) {
        const key = p.attribution_log_id as string;
        if (!paymentsByLogId.has(key)) paymentsByLogId.set(key, []);
        paymentsByLogId.get(key)!.push(p);
      }

      // Group logs by variant
      const variantMap = new Map<string, { logIds: string[]; visitors: number; submitted: number; approved: number }>();

      for (const log of logs) {
        const v = log.variant || 'none';
        if (!variantMap.has(v)) variantMap.set(v, { logIds: [], visitors: 0, submitted: 0, approved: 0 });
        const entry = variantMap.get(v)!;
        entry.logIds.push(log.id);
        entry.visitors++;

        const logPayments = paymentsByLogId.get(log.id) || [];
        entry.submitted += logPayments.length;
        entry.approved += logPayments.filter((p) => p.status === 'approved').length;
      }

      // Build variant metrics
      const variants: VariantMetrics[] = [];
      for (const [variant, stats] of variantMap.entries()) {
        variants.push({
          variant,
          visitors: stats.visitors,
          submitted: stats.submitted,
          approved: stats.approved,
          conversionRate: stats.visitors > 0 ? (stats.approved / stats.visitors) * 100 : 0,
          revenue: stats.approved * PRICE_UZS,
        });
      }

      // Sort: A first, then B, then none
      const sortOrder: Record<string, number> = { A: 0, B: 1, none: 2 };
      variants.sort((a, b) => (sortOrder[a.variant] ?? 3) - (sortOrder[b.variant] ?? 3));

      // Significance test (A vs B)
      const variantA = variants.find((v) => v.variant === 'A');
      const variantB = variants.find((v) => v.variant === 'B');
      const significance = variantA && variantB
        ? calculateSignificance(variantA, variantB)
        : null;

      // --- Survey aggregation (Variant B only) ---
      const variantBLogIds = new Set(variantMap.get('B')?.logIds || []);
      const variantBSurveys = surveys.filter((s) => variantBLogIds.has(s.attribution_id));

      // Build set of attribution IDs that had approved payments
      const approvedAttributionIds = new Set<string>();
      for (const p of filteredPayments) {
        if (p.status === 'approved' && p.attribution_log_id) {
          approvedAttributionIds.add(p.attribution_log_id);
        }
      }

      // Helper: build distribution for a question
      function buildDistribution(
        questionField: 'q1_clothing_type' | 'q2_photo_method' | 'q3_photo_pain',
        labelMap: Record<string, string>
      ): SurveyDistribution[] {
        const counts = new Map<string, { count: number; converted: number; respondentIds: string[] }>();

        for (const s of variantBSurveys) {
          const val = s[questionField];
          if (!val) continue;
          if (!counts.has(val)) counts.set(val, { count: 0, converted: 0, respondentIds: [] });
          const entry = counts.get(val)!;
          entry.count++;
          entry.respondentIds.push(s.attribution_id);
          if (approvedAttributionIds.has(s.attribution_id)) {
            entry.converted++;
          }
        }

        return Object.entries(labelMap).map(([key, label]) => {
          const entry = counts.get(key) || { count: 0, converted: 0, respondentIds: [] };
          return {
            key,
            label,
            count: entry.count,
            converted: entry.converted,
            respondents: entry.count,
            conversionRate: entry.count > 0 ? (entry.converted / entry.count) * 100 : 0,
          };
        });
      }

      const q1 = buildDistribution('q1_clothing_type', Q1_LABELS);
      const q2 = buildDistribution('q2_photo_method', Q2_LABELS);
      const q3 = buildDistribution('q3_photo_pain', Q3_LABELS);

      // Q4: frequency count of free-text answers
      const q4Map = new Map<string, number>();
      for (const s of variantBSurveys) {
        const val = s.q4_sales_channels?.trim();
        if (!val) continue;
        q4Map.set(val, (q4Map.get(val) || 0) + 1);
      }
      const q4: Q4Entry[] = [...q4Map.entries()]
        .map(([answer, count]) => ({ answer, count }))
        .sort((a, b) => b.count - a.count);

      const variantBVisitors = variantMap.get('B')?.visitors || 0;
      const responseRate = variantBVisitors > 0
        ? (variantBSurveys.length / variantBVisitors) * 100
        : 0;

      const survey: SurveySummary = {
        q1,
        q2,
        q3,
        q4,
        responseRate,
        totalResponses: variantBSurveys.length,
        variantBVisitors,
      };

      setData({ variants, significance, survey });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // CSV export
  const exportCSV = useCallback(() => {
    if (rawSurveys.length === 0) return;

    const headers = ['Attribution ID', 'Clothing Type', 'Photo Method', 'Pain Point', 'Sales Channels', 'Date'];
    const rows = rawSurveys.map((s) => [
      s.attribution_id,
      s.q1_clothing_type ? (Q1_LABELS[s.q1_clothing_type] || s.q1_clothing_type) : '',
      s.q2_photo_method ? (Q2_LABELS[s.q2_photo_method] || s.q2_photo_method) : '',
      s.q3_photo_pain ? (Q3_LABELS[s.q3_photo_pain] || s.q3_photo_pain) : '',
      s.q4_sales_channels || '',
      s.created_at ? new Date(s.created_at).toISOString().split('T')[0] : '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `safa-ab-survey-${dateStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [rawSurveys]);

  return { data, loading, error, exportCSV, refresh: fetchData };
};
