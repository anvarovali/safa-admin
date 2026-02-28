import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { fetchTestUserIds, buildNotInFilter } from '../lib/testUsers';

export interface GenerationSummary {
  totalGenerations: number;
  completedCount: number;
  failedCount: number;
  inProgressCount: number;
  successRate: number;
  avgProcessingTime: number;
  uniqueUsers: number;
  todayCount: number;
}

export interface GenerationRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string | null;
  workflow_name: string;
  status: string;
  output_image_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  processing_time: number | null;
}

export interface WorkflowBreakdown {
  workflow_id: string;
  workflow_name: string;
  count: number;
  completed: number;
  failed: number;
  success_rate: number;
}

export interface StatusDistribution {
  status: string;
  count: number;
}

type StatusFilter = 'all' | 'completed' | 'failed' | 'processing' | 'pending' | 'queued';
type SortField = 'created_at' | 'status';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZE = 25;

export const useGenerations = () => {
  const [summary, setSummary] = useState<GenerationSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [generations, setGenerations] = useState<GenerationRow[]>([]);
  const [generationsLoading, setGenerationsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);

  const [workflowBreakdown, setWorkflowBreakdown] = useState<WorkflowBreakdown[]>([]);
  const [workflowBreakdownLoading, setWorkflowBreakdownLoading] = useState(true);

  const [statusDistribution, setStatusDistribution] = useState<StatusDistribution[]>([]);
  const [statusDistributionLoading, setStatusDistributionLoading] = useState(true);

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [searchTerm, setSearchTerm] = useState('');

  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
        return prev;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let query = supabase
        .from('generations')
        .select('id, status, user_id, created_at, completed_at');

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = data || [];
      const totalGenerations = rows.length;
      const completedCount = rows.filter((r) => r.status === 'completed').length;
      const failedCount = rows.filter((r) => r.status === 'failed').length;
      const inProgressCount = rows.filter((r) => r.status === 'processing').length;
      const successRate = totalGenerations > 0
        ? Math.round((completedCount / totalGenerations) * 1000) / 10
        : 0;

      // Avg processing time for completed generations
      let totalTime = 0;
      let timeCount = 0;
      for (const row of rows) {
        if (row.status === 'completed' && row.created_at && row.completed_at) {
          const diff = new Date(row.completed_at).getTime() - new Date(row.created_at).getTime();
          if (diff > 0) {
            totalTime += diff;
            timeCount++;
          }
        }
      }
      const avgProcessingTime = timeCount > 0 ? Math.round(totalTime / timeCount / 1000) : 0;

      // Unique users
      const uniqueUsers = new Set(rows.map((r) => r.user_id)).size;

      // Today count
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayCount = rows.filter((r) => new Date(r.created_at) >= todayStart).length;

      setSummary({
        totalGenerations,
        completedCount,
        failedCount,
        inProgressCount,
        successRate,
        avgProcessingTime,
        uniqueUsers,
        todayCount,
      });
    } catch {
      // non-critical
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchGenerations = useCallback(async (
    currentPage: number,
    currentFilter: StatusFilter,
    currentSortField: SortField,
    currentSortDirection: SortDirection,
    currentSearch: string,
  ) => {
    setGenerationsLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      // Count query
      let countQuery = supabase
        .from('generations')
        .select('id', { count: 'exact', head: true });

      if (notIn) {
        countQuery = countQuery.not('user_id', 'in', notIn);
      }

      if (currentFilter !== 'all') {
        countQuery = countQuery.eq('status', currentFilter);
      }

      const { count } = await countQuery;
      setTotalCount(count ?? 0);

      // Data query (no FK from generations.user_id to profiles, so fetch separately)
      let query = supabase
        .from('generations')
        .select(`
          id,
          user_id,
          status,
          output_image_url,
          error_message,
          created_at,
          completed_at,
          workflow:workflows!generations_workflow_id_fkey (name_en)
        `);

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      if (currentFilter !== 'all') {
        query = query.eq('status', currentFilter);
      }

      query = query
        .order(currentSortField, { ascending: currentSortDirection === 'asc' })
        .range(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE - 1);

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profiles for the user_ids in this page
      const userIds = [...new Set((data || []).map((r: any) => r.user_id).filter(Boolean))];
      const profileMap = new Map<string, { name: string | null; email: string | null }>();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, name, email')
          .in('id', userIds);
        for (const p of profiles || []) {
          profileMap.set(p.id, { name: p.name, email: p.email });
        }
      }

      const mapped: GenerationRow[] = (data || []).map((row: any) => {
        let processingTime: number | null = null;
        if (row.created_at && row.completed_at) {
          const diff = new Date(row.completed_at).getTime() - new Date(row.created_at).getTime();
          if (diff > 0) processingTime = Math.round(diff / 1000);
        }
        const profile = profileMap.get(row.user_id);

        return {
          id: row.id,
          user_id: row.user_id,
          user_name: profile?.name || 'Unknown',
          user_email: profile?.email || null,
          workflow_name: row.workflow?.name_en || 'Unknown',
          status: row.status,
          output_image_url: row.output_image_url,
          error_message: row.error_message,
          created_at: row.created_at,
          completed_at: row.completed_at,
          processing_time: processingTime,
        };
      });

      // Client-side search
      if (currentSearch.trim()) {
        const term = currentSearch.toLowerCase();
        const filtered = mapped.filter(
          (r) =>
            r.user_name.toLowerCase().includes(term) ||
            (r.user_email && r.user_email.toLowerCase().includes(term)) ||
            r.workflow_name.toLowerCase().includes(term) ||
            (r.error_message && r.error_message.toLowerCase().includes(term))
        );
        setGenerations(filtered);
      } else {
        setGenerations(mapped);
      }
    } catch {
      // non-critical
    } finally {
      setGenerationsLoading(false);
    }
  }, []);

  const fetchWorkflowBreakdown = useCallback(async () => {
    setWorkflowBreakdownLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let query = supabase
        .from('generations')
        .select(`
          status,
          workflow_id
        `);

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = data || [];
      const grouped = new Map<string, { count: number; completed: number; failed: number }>();

      for (const row of rows as any[]) {
        const workflowId = row.workflow_id;
        if (!workflowId) continue;

        const entry = grouped.get(workflowId) || { count: 0, completed: 0, failed: 0 };
        entry.count++;
        if (row.status === 'completed') entry.completed++;
        if (row.status === 'failed') entry.failed++;
        grouped.set(workflowId, entry);
      }

      // Fetch workflow names separately
      const workflowIds = [...grouped.keys()];
      const workflowNameMap = new Map<string, string>();
      if (workflowIds.length > 0) {
        const { data: workflows } = await supabase
          .from('workflows')
          .select('id, name_en')
          .in('id', workflowIds);
        for (const w of workflows || []) {
          workflowNameMap.set(w.id, w.name_en || 'Unknown');
        }
      }

      const breakdown: WorkflowBreakdown[] = Array.from(grouped.entries()).map(([id, d]) => ({
        workflow_id: id,
        workflow_name: workflowNameMap.get(id) || 'Unknown',
        count: d.count,
        completed: d.completed,
        failed: d.failed,
        success_rate: d.count > 0 ? Math.round((d.completed / d.count) * 1000) / 10 : 0,
      }));

      breakdown.sort((a, b) => b.count - a.count);
      setWorkflowBreakdown(breakdown);
    } catch {
      // non-critical
    } finally {
      setWorkflowBreakdownLoading(false);
    }
  }, []);

  const fetchStatusDistribution = useCallback(async () => {
    setStatusDistributionLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let query = supabase
        .from('generations')
        .select('status');

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = data || [];
      const counts = new Map<string, number>();

      for (const row of rows) {
        counts.set(row.status, (counts.get(row.status) || 0) + 1);
      }

      const distribution: StatusDistribution[] = Array.from(counts.entries())
        .map(([status, count]) => ({ status, count }))
        .sort((a, b) => b.count - a.count);

      setStatusDistribution(distribution);
    } catch {
      // non-critical
    } finally {
      setStatusDistributionLoading(false);
    }
  }, []);

  // Re-fetch generations when filter, sort, or page changes
  useEffect(() => {
    fetchGenerations(page, filter, sortField, sortDirection, searchTerm);
  }, [page, filter, sortField, sortDirection, searchTerm]);

  // Initial load for summary, workflow breakdown, status distribution
  useEffect(() => {
    fetchSummary();
    fetchWorkflowBreakdown();
    fetchStatusDistribution();
  }, []);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const goToNextPage = useCallback(() => {
    setPage((p) => Math.min(p + 1, totalPages - 1));
  }, [totalPages]);

  const goToPrevPage = useCallback(() => {
    setPage((p) => Math.max(p - 1, 0));
  }, []);

  const setFilterAndReset = useCallback((f: StatusFilter) => {
    setFilter(f);
    setPage(0);
  }, []);

  const setSearchAndReset = useCallback((term: string) => {
    setSearchTerm(term);
    setPage(0);
  }, []);

  return {
    summary,
    summaryLoading,
    generations,
    generationsLoading,
    workflowBreakdown,
    workflowBreakdownLoading,
    statusDistribution,
    statusDistributionLoading,
    filter,
    setFilter: setFilterAndReset,
    sortField,
    sortDirection,
    handleSort,
    searchTerm,
    setSearchTerm: setSearchAndReset,
    page,
    totalPages,
    goToNextPage,
    goToPrevPage,
  };
};

export const useCapacity = () => {
  const [activeCount, setActiveCount] = useState(0);
  const [maxConcurrent, setMaxConcurrent] = useState(70);
  const [capacityLoading, setCapacityLoading] = useState(true);

  const fetchCapacity = useCallback(async () => {
    setCapacityLoading(true);
    try {
      // Fetch active count: pending/processing within last 15 minutes
      const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count, error: countError } = await supabase
        .from('generations')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'processing'])
        .gte('created_at', fifteenMinAgo);

      if (countError) throw countError;
      setActiveCount(count ?? 0);

      // Fetch max_concurrent_generations from configs
      const { data: configData, error: configError } = await supabase
        .from('configs')
        .select('value')
        .eq('key', 'max_concurrent_generations')
        .maybeSingle();

      if (!configError && configData?.value) {
        setMaxConcurrent(parseInt(configData.value, 10) || 70);
      }
    } catch {
      // non-critical
    } finally {
      setCapacityLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCapacity();
    // Refresh every 30 seconds
    const interval = setInterval(fetchCapacity, 30000);
    return () => clearInterval(interval);
  }, [fetchCapacity]);

  return { activeCount, maxConcurrent, capacityLoading };
};
