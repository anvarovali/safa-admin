import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { fetchTestUserIds, buildNotInFilter } from '../lib/testUsers';

export interface RatingSummary {
  totalRatings: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;
  lowRatingCount: number;
  withCommentCount: number;
}

export interface RatingRow {
  id: string;
  generation_id: string;
  user_id: string;
  user_name: string;
  user_email: string | null;
  rating: number;
  comment: string | null;
  reasons: string[];
  workflow_name: string;
  output_image_url: string | null;
  created_at: string;
}

export interface WorkflowRatingAvg {
  workflow_id: string;
  workflow_name: string;
  avg_rating: number;
  rating_count: number;
}

type RatingFilter = 'all' | 'low' | 'high';
type SortField = 'created_at' | 'rating';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZE = 25;

export const useRatings = () => {
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [ratings, setRatings] = useState<RatingRow[]>([]);
  const [ratingsLoading, setRatingsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);

  const [workflowAverages, setWorkflowAverages] = useState<WorkflowRatingAvg[]>([]);
  const [workflowAveragesLoading, setWorkflowAveragesLoading] = useState(true);

  const [filter, setFilter] = useState<RatingFilter>('all');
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
        .from('generation_ratings')
        .select('id, rating, comment');

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      const { data, error } = await query;

      if (error) throw error;

      const rows = data || [];
      const totalRatings = rows.length;
      const averageRating = totalRatings > 0
        ? Math.round((rows.reduce((sum, r) => sum + r.rating, 0) / totalRatings) * 10) / 10
        : 0;

      const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      let lowRatingCount = 0;
      let withCommentCount = 0;

      for (const row of rows) {
        ratingDistribution[row.rating] = (ratingDistribution[row.rating] || 0) + 1;
        if (row.rating <= 2) lowRatingCount++;
        if (row.comment) withCommentCount++;
      }

      setSummary({ totalRatings, averageRating, ratingDistribution, lowRatingCount, withCommentCount });
    } catch {
      // non-critical
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchRatings = useCallback(async (currentPage: number, currentFilter: RatingFilter, currentSortField: SortField, currentSortDirection: SortDirection, currentSearch: string) => {
    setRatingsLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      // Build base query for count
      let countQuery = supabase
        .from('generation_ratings')
        .select('id', { count: 'exact', head: true });

      if (notIn) {
        countQuery = countQuery.not('user_id', 'in', notIn);
      }

      if (currentFilter === 'low') {
        countQuery = countQuery.lte('rating', 2);
      } else if (currentFilter === 'high') {
        countQuery = countQuery.gte('rating', 4);
      }

      const { count } = await countQuery;
      setTotalCount(count ?? 0);

      // Build data query (no FK from user_id to profiles, so fetch profiles separately)
      let query = supabase
        .from('generation_ratings')
        .select(`
          id,
          generation_id,
          user_id,
          rating,
          comment,
          created_at,
          generation:generations!generation_ratings_generation_id_fkey (
            output_image_url,
            workflow:workflows (name_en)
          ),
          generation_rating_reasons (
            reason:rating_feedback_reasons (
              rating_feedback_reason_translations (language_code, label)
            )
          )
        `);

      if (notIn) {
        query = query.not('user_id', 'in', notIn);
      }

      if (currentFilter === 'low') {
        query = query.lte('rating', 2);
      } else if (currentFilter === 'high') {
        query = query.gte('rating', 4);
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

      const mapped: RatingRow[] = (data || []).map((row: any) => {
        const reasons: string[] = (row.generation_rating_reasons || [])
          .map((rr: any) => {
            const translations = rr.reason?.rating_feedback_reason_translations || [];
            const enTrans = translations.find((t: any) => t.language_code === 'en');
            return enTrans?.label || null;
          })
          .filter(Boolean);

        const profile = profileMap.get(row.user_id);
        return {
          id: row.id,
          generation_id: row.generation_id,
          user_id: row.user_id,
          user_name: profile?.name || 'Unknown',
          user_email: profile?.email || null,
          rating: row.rating,
          comment: row.comment,
          reasons,
          workflow_name: row.generation?.workflow?.name_en || 'Unknown',
          output_image_url: row.generation?.output_image_url || null,
          created_at: row.created_at,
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
            (r.comment && r.comment.toLowerCase().includes(term))
        );
        setRatings(filtered);
      } else {
        setRatings(mapped);
      }
    } catch {
      // non-critical
    } finally {
      setRatingsLoading(false);
    }
  }, []);

  const fetchWorkflowAverages = useCallback(async () => {
    setWorkflowAveragesLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let ratingsQuery = supabase
        .from('generation_ratings')
        .select(`
          rating,
          generation:generations!generation_ratings_generation_id_fkey (
            workflow_id,
            workflow:workflows (name_en)
          )
        `);

      if (notIn) {
        ratingsQuery = ratingsQuery.not('user_id', 'in', notIn);
      }

      const { data, error } = await ratingsQuery;

      if (error) throw error;

      const rows = data || [];
      const grouped = new Map<string, { name: string; sum: number; count: number }>();

      for (const row of rows as any[]) {
        const workflowId = row.generation?.workflow_id;
        const workflowName = row.generation?.workflow?.name_en;
        if (!workflowId) continue;

        const entry = grouped.get(workflowId) || { name: workflowName || 'Unknown', sum: 0, count: 0 };
        entry.sum += row.rating;
        entry.count++;
        grouped.set(workflowId, entry);
      }

      const averages: WorkflowRatingAvg[] = Array.from(grouped.entries()).map(([id, data]) => ({
        workflow_id: id,
        workflow_name: data.name,
        avg_rating: Math.round((data.sum / data.count) * 10) / 10,
        rating_count: data.count,
      }));

      averages.sort((a, b) => b.rating_count - a.rating_count);
      setWorkflowAverages(averages);
    } catch {
      // non-critical
    } finally {
      setWorkflowAveragesLoading(false);
    }
  }, []);

  // Re-fetch ratings when filter, sort, or page changes
  useEffect(() => {
    fetchRatings(page, filter, sortField, sortDirection, searchTerm);
  }, [page, filter, sortField, sortDirection, searchTerm]);

  // Initial load for summary and workflow averages
  useEffect(() => {
    fetchSummary();
    fetchWorkflowAverages();
  }, []);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const goToNextPage = useCallback(() => {
    setPage((p) => Math.min(p + 1, totalPages - 1));
  }, [totalPages]);

  const goToPrevPage = useCallback(() => {
    setPage((p) => Math.max(p - 1, 0));
  }, []);

  const setFilterAndReset = useCallback((f: RatingFilter) => {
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
    ratings,
    ratingsLoading,
    workflowAverages,
    workflowAveragesLoading,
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
