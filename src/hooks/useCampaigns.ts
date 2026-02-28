import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export type CampaignTimeRange = '7d' | '30d' | '90d' | 'all';
export type ViewMode = 'ad' | 'campaign';
export type SortDirection = 'asc' | 'desc';

export interface CampaignRow {
  key: string;
  source: string;
  medium: string;
  visitors: number;
  submitted: number;
  approved: number;
  conversionRate: number;
  revenue: number;
}

export interface CityBreakdown {
  city: string;
  count: number;
  percentage: number;
}

export interface DeviceBreakdown {
  device: string;
  count: number;
  percentage: number;
}

export interface DailyTimeline {
  date: string;
  visitors: number;
  conversions: number;
}

export interface CampaignDetail {
  cityBreakdown: CityBreakdown[];
  deviceBreakdown: DeviceBreakdown[];
  dailyTimeline: DailyTimeline[];
}

interface AttributionLog {
  id: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  city: string | null;
  device: string | null;
  created_at: string;
}

interface Payment {
  id: string;
  attribution_log_id: string | null;
  status: string;
  created_at: string;
}

const PRICE_UZS = 99_000;
const NULL_LABEL = 'Direct / No UTM';

function getStartDate(timeRange: CampaignTimeRange): string | null {
  if (timeRange === 'all') return null;
  const now = new Date();
  const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  now.setDate(now.getDate() - days);
  return now.toISOString();
}

export const useCampaigns = (timeRange: CampaignTimeRange) => {
  const [rawLogs, setRawLogs] = useState<AttributionLog[]>([]);
  const [rawPayments, setRawPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('ad');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof CampaignRow>('visitors');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Fetch raw data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const startDate = getStartDate(timeRange);

      let logsQuery = supabase
        .from('attribution_logs')
        .select('id, utm_source, utm_medium, utm_campaign, utm_content, city, device, created_at');
      if (startDate) logsQuery = logsQuery.gte('created_at', startDate);

      const paymentsQuery = supabase
        .from('payments')
        .select('id, attribution_log_id, status, created_at');

      const [logsResult, paymentsResult] = await Promise.all([
        logsQuery,
        paymentsQuery,
      ]);

      if (logsResult.error) throw logsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      setRawLogs(logsResult.data || []);
      setRawPayments(paymentsResult.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Build paymentsByLogId map
  const paymentsByLogId = useMemo(() => {
    const logIdSet = new Set(rawLogs.map((l) => l.id));
    const map = new Map<string, Payment[]>();
    for (const p of rawPayments) {
      if (p.attribution_log_id && logIdSet.has(p.attribution_log_id)) {
        if (!map.has(p.attribution_log_id)) map.set(p.attribution_log_id, []);
        map.get(p.attribution_log_id)!.push(p);
      }
    }
    return map;
  }, [rawLogs, rawPayments]);

  // Aggregate rows based on viewMode, search, and sort
  const rows = useMemo(() => {
    const groupMap = new Map<string, {
      source: string;
      medium: string;
      visitors: number;
      submitted: number;
      approved: number;
    }>();

    for (const log of rawLogs) {
      const groupKey = viewMode === 'ad'
        ? (log.utm_content || NULL_LABEL)
        : (log.utm_campaign || NULL_LABEL);

      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, {
          source: log.utm_source || NULL_LABEL,
          medium: log.utm_medium || NULL_LABEL,
          visitors: 0,
          submitted: 0,
          approved: 0,
        });
      }

      const agg = groupMap.get(groupKey)!;
      agg.visitors++;

      // Update source/medium from the first non-null value
      if (agg.source === NULL_LABEL && log.utm_source) {
        agg.source = log.utm_source;
      }
      if (agg.medium === NULL_LABEL && log.utm_medium) {
        agg.medium = log.utm_medium;
      }

      const payments = paymentsByLogId.get(log.id) || [];
      for (const p of payments) {
        agg.submitted++;
        if (p.status === 'approved') {
          agg.approved++;
        }
      }
    }

    let result: CampaignRow[] = [...groupMap.entries()].map(([key, agg]) => ({
      key,
      source: agg.source,
      medium: agg.medium,
      visitors: agg.visitors,
      submitted: agg.submitted,
      approved: agg.approved,
      conversionRate: agg.visitors > 0 ? (agg.approved / agg.visitors) * 100 : 0,
      revenue: agg.approved * PRICE_UZS,
    }));

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.key.toLowerCase().includes(term) ||
          r.source.toLowerCase().includes(term) ||
          r.medium.toLowerCase().includes(term)
      );
    }

    // Sort
    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'desc' ? bVal - aVal : aVal - bVal;
      }
      return sortDirection === 'desc'
        ? String(bVal).localeCompare(String(aVal))
        : String(aVal).localeCompare(String(bVal));
    });

    return result;
  }, [rawLogs, paymentsByLogId, viewMode, searchTerm, sortField, sortDirection]);

  // Handle sort toggle
  const handleSort = useCallback((field: keyof CampaignRow) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
        return field;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  // Get detail for a specific key
  const getDetail = useCallback(
    (key: string): CampaignDetail => {
      // Filter logs for this key
      const matchingLogs = rawLogs.filter((log) => {
        const groupKey = viewMode === 'ad'
          ? (log.utm_content || NULL_LABEL)
          : (log.utm_campaign || NULL_LABEL);
        return groupKey === key;
      });

      // City breakdown
      const cityMap = new Map<string, number>();
      for (const log of matchingLogs) {
        const city = log.city || 'Unknown';
        cityMap.set(city, (cityMap.get(city) || 0) + 1);
      }
      const totalVisitors = matchingLogs.length;
      const cityBreakdown: CityBreakdown[] = [...cityMap.entries()]
        .map(([city, count]) => ({
          city,
          count,
          percentage: totalVisitors > 0 ? (count / totalVisitors) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count);

      // Device breakdown
      const deviceMap = new Map<string, number>();
      for (const log of matchingLogs) {
        const device = log.device || 'Unknown';
        deviceMap.set(device, (deviceMap.get(device) || 0) + 1);
      }
      const deviceBreakdown: DeviceBreakdown[] = [...deviceMap.entries()]
        .map(([device, count]) => ({
          device,
          count,
          percentage: totalVisitors > 0 ? (count / totalVisitors) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count);

      // Daily timeline
      const dailyMap = new Map<string, { visitors: number; conversions: number }>();
      for (const log of matchingLogs) {
        const date = log.created_at.split('T')[0];
        if (!dailyMap.has(date)) dailyMap.set(date, { visitors: 0, conversions: 0 });
        dailyMap.get(date)!.visitors++;

        const payments = paymentsByLogId.get(log.id) || [];
        for (const p of payments) {
          if (p.status === 'approved') {
            dailyMap.get(date)!.conversions++;
          }
        }
      }
      const dailyTimeline: DailyTimeline[] = [...dailyMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({ date, ...data }));

      return { cityBreakdown, deviceBreakdown, dailyTimeline };
    },
    [rawLogs, paymentsByLogId, viewMode]
  );

  // Export CSV
  const exportCSV = useCallback(() => {
    const headers = [
      viewMode === 'ad' ? 'Ad (utm_content)' : 'Campaign (utm_campaign)',
      'Source',
      'Medium',
      'Visitors',
      'Submitted',
      'Approved',
      'Conv. Rate (%)',
      'Revenue (UZS)',
    ];

    const csvRows = rows.map((r) => [
      `"${r.key.replace(/"/g, '""')}"`,
      `"${r.source.replace(/"/g, '""')}"`,
      `"${r.medium.replace(/"/g, '""')}"`,
      r.visitors,
      r.submitted,
      r.approved,
      r.conversionRate.toFixed(1),
      r.revenue,
    ]);

    const BOM = '\uFEFF';
    const csvContent = BOM + [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `safa-campaigns-${date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [rows, viewMode]);

  return {
    rows,
    loading,
    error,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    sortField,
    sortDirection,
    handleSort,
    getDetail,
    exportCSV,
    refresh: fetchData,
  };
};
