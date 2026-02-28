import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export type MarketingTimeRange = '7d' | '30d' | '90d' | 'all';

export interface MarketingKPIs {
  totalVisitors: number;
  totalSubmitted: number;
  totalApproved: number;
  totalRejected: number;
  totalPending: number;
  conversionRate: number;
  revenue: number;
}

export interface FunnelStep {
  label: string;
  count: number;
  percentage: number;
}

export interface DailyTrend {
  date: string;
  visitors: number;
  conversions: number;
}

export interface VariantSummary {
  variant: string;
  visitors: number;
  conversions: number;
  conversionRate: number;
}

export interface TopAd {
  utmContent: string;
  visitors: number;
  conversions: number;
  conversionRate: number;
}

function getStartDate(timeRange: MarketingTimeRange): string | null {
  if (timeRange === 'all') return null;
  const now = new Date();
  const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  now.setDate(now.getDate() - days);
  return now.toISOString();
}

const PRICE_UZS = 99_000;

export const useMarketing = (timeRange: MarketingTimeRange) => {
  const [kpis, setKpis] = useState<MarketingKPIs | null>(null);
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [dailyTrend, setDailyTrend] = useState<DailyTrend[]>([]);
  const [variants, setVariants] = useState<VariantSummary[]>([]);
  const [topAds, setTopAds] = useState<TopAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const startDate = getStartDate(timeRange);

      // Fetch attribution_logs and payments in parallel
      let logsQuery = supabase
        .from('attribution_logs')
        .select('id, created_at, variant, utm_content');
      if (startDate) logsQuery = logsQuery.gte('created_at', startDate);

      let paymentsQuery = supabase
        .from('payments')
        .select('id, attribution_log_id, status');

      const [logsResult, paymentsResult] = await Promise.all([
        logsQuery,
        paymentsQuery,
      ]);

      if (logsResult.error) throw logsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      const logs = logsResult.data || [];
      const payments = paymentsResult.data || [];

      // Build a set of log IDs for this time range
      const logIdSet = new Set(logs.map((l) => l.id));

      // Filter payments to only those linked to logs in the time range
      const filteredPayments = payments.filter(
        (p) => p.attribution_log_id && logIdSet.has(p.attribution_log_id)
      );

      // Build a map from log_id -> payments
      const paymentsByLogId = new Map<string, typeof filteredPayments>();
      for (const p of filteredPayments) {
        const key = p.attribution_log_id as string;
        if (!paymentsByLogId.has(key)) paymentsByLogId.set(key, []);
        paymentsByLogId.get(key)!.push(p);
      }

      // --- KPIs ---
      const totalVisitors = logs.length;
      const totalSubmitted = filteredPayments.length;
      const totalApproved = filteredPayments.filter((p) => p.status === 'approved').length;
      const totalRejected = filteredPayments.filter((p) => p.status === 'rejected').length;
      const totalPending = filteredPayments.filter((p) => p.status === 'pending').length;
      const conversionRate = totalVisitors > 0 ? (totalApproved / totalVisitors) * 100 : 0;
      const revenue = totalApproved * PRICE_UZS;

      setKpis({
        totalVisitors,
        totalSubmitted,
        totalApproved,
        totalRejected,
        totalPending,
        conversionRate,
        revenue,
      });

      // --- Funnel ---
      setFunnel([
        {
          label: 'Visitors',
          count: totalVisitors,
          percentage: 100,
        },
        {
          label: 'Submitted',
          count: totalSubmitted,
          percentage: totalVisitors > 0 ? (totalSubmitted / totalVisitors) * 100 : 0,
        },
        {
          label: 'Approved',
          count: totalApproved,
          percentage: totalVisitors > 0 ? (totalApproved / totalVisitors) * 100 : 0,
        },
      ]);

      // --- Daily Trends ---
      const dailyMap = new Map<string, { visitors: number; conversions: number }>();
      for (const log of logs) {
        const date = log.created_at.split('T')[0];
        if (!dailyMap.has(date)) dailyMap.set(date, { visitors: 0, conversions: 0 });
        dailyMap.get(date)!.visitors++;
      }
      // Count approved payments per day (by the log's created_at date)
      for (const p of filteredPayments) {
        if (p.status === 'approved' && p.attribution_log_id) {
          const log = logs.find((l) => l.id === p.attribution_log_id);
          if (log) {
            const date = log.created_at.split('T')[0];
            if (dailyMap.has(date)) {
              dailyMap.get(date)!.conversions++;
            }
          }
        }
      }
      const sortedDays = [...dailyMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({ date, ...data }));
      setDailyTrend(sortedDays);

      // --- Variant Summaries ---
      const variantMap = new Map<string, { visitors: number; conversions: number }>();
      for (const log of logs) {
        const v = log.variant || 'Unknown';
        if (!variantMap.has(v)) variantMap.set(v, { visitors: 0, conversions: 0 });
        variantMap.get(v)!.visitors++;
      }
      for (const p of filteredPayments) {
        if (p.status === 'approved' && p.attribution_log_id) {
          const log = logs.find((l) => l.id === p.attribution_log_id);
          if (log) {
            const v = log.variant || 'Unknown';
            if (variantMap.has(v)) {
              variantMap.get(v)!.conversions++;
            }
          }
        }
      }
      const variantSummaries: VariantSummary[] = [...variantMap.entries()].map(
        ([variant, data]) => ({
          variant,
          visitors: data.visitors,
          conversions: data.conversions,
          conversionRate: data.visitors > 0 ? (data.conversions / data.visitors) * 100 : 0,
        })
      );
      setVariants(variantSummaries);

      // --- Top 3 Ads ---
      const adMap = new Map<string, { visitors: number; conversions: number }>();
      for (const log of logs) {
        const utm = log.utm_content || 'direct';
        if (!adMap.has(utm)) adMap.set(utm, { visitors: 0, conversions: 0 });
        adMap.get(utm)!.visitors++;
      }
      for (const p of filteredPayments) {
        if (p.status === 'approved' && p.attribution_log_id) {
          const log = logs.find((l) => l.id === p.attribution_log_id);
          if (log) {
            const utm = log.utm_content || 'direct';
            if (adMap.has(utm)) {
              adMap.get(utm)!.conversions++;
            }
          }
        }
      }
      const topAdsList: TopAd[] = [...adMap.entries()]
        .map(([utmContent, data]) => ({
          utmContent,
          visitors: data.visitors,
          conversions: data.conversions,
          conversionRate: data.visitors > 0 ? (data.conversions / data.visitors) * 100 : 0,
        }))
        .sort((a, b) => b.conversionRate - a.conversionRate)
        .slice(0, 3);
      setTopAds(topAdsList);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    kpis,
    funnel,
    dailyTrend,
    variants,
    topAds,
    loading,
    error,
    refresh: fetchData,
  };
};
