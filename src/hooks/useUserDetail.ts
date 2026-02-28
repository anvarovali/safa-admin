import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface UserProfile {
  id: string;
  name: string;
  phone_number: string | null;
  email: string | null;
  credits: number;
  created_at: string;
  app_version: string | null;
  device_model: string | null;
  os_version: string | null;
  last_active_at: string | null;
  is_test_user: boolean;
}

export interface UserStats {
  totalGenerations: number;
  completedGenerations: number;
  failedGenerations: number;
  successRate: number;
  creditsSpent: number;
  creditsPurchased: number;
  purchasedWorkflows: number;
  favoritedCount: number;
  avgGenerationTime: number;
}

export interface GenerationRecord {
  id: string;
  created_at: string;
  workflow_name: string;
  ai_model_name: string;
  status: string;
  processing_time: number | null;
  error_message: string | null;
  output_image_url: string | null;
  input_images: Record<string, string>;
}

export interface TransactionRecord {
  id: string;
  created_at: string;
  type: string;
  amount: number;
  description: string | null;
}

export interface PurchasedWorkflow {
  id: string;
  workflow_name: string;
  created_at: string;
}

export interface UserRatingRecord {
  id: string;
  created_at: string;
  rating: number;
  comment: string | null;
  reasons: string[];
  workflow_name: string;
  output_image_url: string | null;
}

interface UserFinancialSummary {
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  purchaseRevenue: number;
  generationCount: number;
}

interface UserGenerationCostRow {
  generation_id: string;
  created_at: string;
  workflow_name: string;
  gpt_model_name: string;
  kie_model_name: string;
  gpt_cost: number;
  kie_cost: number;
  total_cost: number;
  credit_cost: number;
  charged_usd: number;
  profit: number;
}

const PAGE_SIZE = 20;

export type { UserFinancialSummary, UserGenerationCostRow };

export const useUserDetail = (userId: string) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  const [stats, setStats] = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [generations, setGenerations] = useState<GenerationRecord[]>([]);
  const [generationsLoading, setGenerationsLoading] = useState(true);
  const [hasMoreGenerations, setHasMoreGenerations] = useState(false);
  const generationsOffset = useRef(0);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState('all');
  const transactionsLoaded = useRef(false);

  const [purchasedWorkflows, setPurchasedWorkflows] = useState<PurchasedWorkflow[]>([]);
  const [purchasedWorkflowsLoading, setPurchasedWorkflowsLoading] = useState(false);

  const [financials, setFinancials] = useState<UserFinancialSummary | null>(null);
  const [financialsLoading, setFinancialsLoading] = useState(false);
  const [generationCosts, setGenerationCosts] = useState<UserGenerationCostRow[]>([]);
  const financialsLoaded = useRef(false);

  const [userRatings, setUserRatings] = useState<UserRatingRecord[]>([]);
  const [userRatingsLoading, setUserRatingsLoading] = useState(false);
  const ratingsLoaded = useRef(false);

  const fetchUser = useCallback(async () => {
    setUserLoading(true);
    setUserError(null);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, phone_number, email, credits, created_at, app_version, device_model, os_version, last_active_at, is_test_user')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setUser(data);
    } catch (err: any) {
      setUserError(err.message);
    } finally {
      setUserLoading(false);
    }
  }, [userId]);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const [
        totalGenRes,
        completedGenRes,
        failedGenRes,
        creditsSpentRes,
        creditsPurchasedRes,
        purchasedWfRes,
        favoritedRes,
        avgTimeRes,
      ] = await Promise.all([
        supabase.from('generations').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        supabase.from('generations').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'completed'),
        supabase.from('generations').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'failed'),
        supabase.from('transactions').select('amount').eq('user_id', userId).lt('amount', 0),
        supabase.from('transactions').select('amount').eq('user_id', userId).eq('type', 'topup'),
        supabase.from('user_workflows').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        supabase.from('user_favorites').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        supabase.from('generations').select('created_at, completed_at').eq('user_id', userId).eq('status', 'completed').not('completed_at', 'is', null),
      ]);

      const totalGenerations = totalGenRes.count ?? 0;
      const completedGenerations = completedGenRes.count ?? 0;
      const failedGenerations = failedGenRes.count ?? 0;
      const successRate = totalGenerations > 0 ? Math.round((completedGenerations / totalGenerations) * 100) : 0;

      const creditsSpent = (creditsSpentRes.data || []).reduce((sum, t) => sum + Math.abs(t.amount), 0);
      const creditsPurchased = (creditsPurchasedRes.data || []).reduce((sum, t) => sum + t.amount, 0);

      const purchasedWorkflows = purchasedWfRes.count ?? 0;
      const favoritedCount = favoritedRes.count ?? 0;

      let avgGenerationTime = 0;
      const timeData = avgTimeRes.data || [];
      if (timeData.length > 0) {
        const totalSeconds = timeData.reduce((sum, row) => {
          const diff = (new Date(row.completed_at).getTime() - new Date(row.created_at).getTime()) / 1000;
          return sum + diff;
        }, 0);
        avgGenerationTime = Math.round(totalSeconds / timeData.length);
      }

      setStats({
        totalGenerations,
        completedGenerations,
        failedGenerations,
        successRate,
        creditsSpent,
        creditsPurchased,
        purchasedWorkflows,
        favoritedCount,
        avgGenerationTime,
      });
    } catch {
      // stats are non-critical, fail silently
    } finally {
      setStatsLoading(false);
    }
  }, [userId]);

  const fetchGenerations = useCallback(async (offset: number, append = false) => {
    setGenerationsLoading(true);
    try {
      const { data, error } = await supabase
        .from('generations')
        .select('id, created_at, status, error_message, output_image_url, input_images, completed_at, selected_model_id, workflow:workflows(name_en), ai_model:ai_models(name)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      if (error) throw error;

      const mapped: GenerationRecord[] = (data || []).map((row: any) => ({
        id: row.id,
        created_at: row.created_at,
        workflow_name: row.workflow?.name_en ?? 'Unknown',
        ai_model_name: row.ai_model?.name ?? 'N/A',
        status: row.status,
        processing_time:
          row.completed_at && row.created_at
            ? Math.round((new Date(row.completed_at).getTime() - new Date(row.created_at).getTime()) / 1000)
            : null,
        error_message: row.error_message,
        output_image_url: row.output_image_url,
        input_images: row.input_images ?? {},
      }));

      setHasMoreGenerations(mapped.length === PAGE_SIZE);

      if (append) {
        setGenerations(prev => [...prev, ...mapped]);
      } else {
        setGenerations(mapped);
      }
    } catch {
      // fail silently
    } finally {
      setGenerationsLoading(false);
    }
  }, [userId]);

  const loadMoreGenerations = useCallback(async () => {
    const newOffset = generationsOffset.current + PAGE_SIZE;
    generationsOffset.current = newOffset;
    await fetchGenerations(newOffset, true);
  }, [fetchGenerations]);

  const fetchTransactions = useCallback(async (filter?: string) => {
    setTransactionsLoading(true);
    transactionsLoaded.current = true;
    try {
      let query = supabase
        .from('transactions')
        .select('id, created_at, type, amount, description')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      const activeFilter = filter ?? transactionFilter;
      if (activeFilter !== 'all') {
        query = query.eq('type', activeFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setTransactions(data || []);
    } catch {
      // fail silently
    } finally {
      setTransactionsLoading(false);
    }
  }, [userId, transactionFilter]);

  const fetchPurchasedWorkflows = useCallback(async () => {
    setPurchasedWorkflowsLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_workflows')
        .select('id, created_at, workflow:workflows(name_en)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setPurchasedWorkflows(
        (data || []).map((row: any) => ({
          id: row.id,
          workflow_name: row.workflow?.name_en ?? 'Unknown',
          created_at: row.created_at,
        }))
      );
    } catch {
      // fail silently
    } finally {
      setPurchasedWorkflowsLoading(false);
    }
  }, [userId]);

  const fetchUserFinancials = useCallback(async () => {
    if (financialsLoaded.current) return;
    financialsLoaded.current = true;
    setFinancialsLoading(true);
    try {
      const isTestUser = user?.is_test_user ?? false;

      // Revenue: topup transactions with paid credits
      const { data: topupTxs } = await supabase
        .from('transactions')
        .select('metadata')
        .eq('user_id', userId)
        .eq('type', 'topup');

      const revenue = (topupTxs || []).reduce((sum, t: any) => {
        if (t.metadata?.credit_type === 'paid') {
          return sum + parseFloat(t.metadata?.usd_amount || '0');
        }
        return sum;
      }, 0);

      const effectiveRevenue = isTestUser ? 0 : revenue;

      // All generations for this user
      const { data: allGenerations } = await supabase
        .from('generations')
        .select('id, created_at, workflow_id, credit_cost')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      const gens = allGenerations || [];
      const genIds = gens.map(g => g.id);

      // Costs: fetch generation_costs in batches of 500
      const costMap: Record<string, { gpt: number; kie: number; gpt_model: string; kie_model: string }> = {};
      for (let i = 0; i < genIds.length; i += 500) {
        const batch = genIds.slice(i, i + 500);
        const { data: costData } = await supabase
          .from('generation_costs')
          .select('generation_id, step_type, cost_usd, model_name')
          .in('generation_id', batch);

        for (const c of costData || []) {
          if (!costMap[c.generation_id]) costMap[c.generation_id] = { gpt: 0, kie: 0, gpt_model: '', kie_model: '' };
          if (c.step_type === 'gpt') {
            costMap[c.generation_id].gpt += Number(c.cost_usd);
            if (c.model_name) costMap[c.generation_id].gpt_model = c.model_name;
          } else if (c.step_type === 'kie') {
            costMap[c.generation_id].kie += Number(c.cost_usd);
            if (c.model_name) costMap[c.generation_id].kie_model = c.model_name;
          }
        }
      }

      // Workflow names
      const workflowIds = [...new Set(gens.map(g => g.workflow_id).filter(Boolean))];
      const workflowNameMap: Record<string, string> = {};
      if (workflowIds.length > 0) {
        const { data: wfData } = await supabase
          .from('workflows')
          .select('id, name')
          .in('id', workflowIds);

        for (const wf of wfData || []) {
          workflowNameMap[wf.id] = wf.name;
        }
      }

      // Charged USD from generation transactions
      const { data: genTxs } = await supabase
        .from('transactions')
        .select('description, metadata')
        .eq('user_id', userId)
        .eq('type', 'generation');

      const genChargedUsdMap: Record<string, number> = {};
      for (const t of genTxs || []) {
        const match = (t.description || '').match(/Generation\s+([0-9a-f-]{36})/i);
        if (match) {
          genChargedUsdMap[match[1]] = parseFloat((t as any).metadata?.charged_usd || '0');
        }
      }

      // Purchase revenue
      const { data: purchaseTxs } = await supabase
        .from('transactions')
        .select('metadata, amount')
        .eq('user_id', userId)
        .eq('type', 'purchase')
        .lt('amount', 0);

      const purchaseRevenue = (purchaseTxs || []).reduce((sum, t: any) => {
        return sum + parseFloat(t.metadata?.charged_usd || '0');
      }, 0);

      const effectivePurchaseRevenue = isTestUser ? 0 : purchaseRevenue;

      // Compute totals
      let totalCost = 0;
      for (const genId of genIds) {
        const c = costMap[genId];
        if (c) totalCost += c.gpt + c.kie;
      }

      const profit = effectiveRevenue - totalCost;
      const margin = effectiveRevenue > 0 ? (profit / effectiveRevenue) * 100 : 0;

      // Build cost rows
      const rows: UserGenerationCostRow[] = gens.map(g => {
        const c = costMap[g.id];
        const gptCost = c?.gpt || 0;
        const kieCost = c?.kie || 0;
        const chargedUsd = isTestUser ? 0 : (genChargedUsdMap[g.id] || 0);
        return {
          generation_id: g.id,
          created_at: g.created_at,
          workflow_name: workflowNameMap[g.workflow_id] || '',
          gpt_model_name: c?.gpt_model || '',
          kie_model_name: c?.kie_model || '',
          gpt_cost: gptCost,
          kie_cost: kieCost,
          total_cost: gptCost + kieCost,
          credit_cost: g.credit_cost || 0,
          charged_usd: chargedUsd,
          profit: chargedUsd - (gptCost + kieCost),
        };
      });

      setFinancials({
        revenue: effectiveRevenue,
        cost: totalCost,
        profit,
        margin,
        purchaseRevenue: effectivePurchaseRevenue,
        generationCount: gens.length,
      });
      setGenerationCosts(rows);
    } catch {
      // financials are non-critical
    } finally {
      setFinancialsLoading(false);
    }
  }, [userId, user]);

  const fetchUserRatings = useCallback(async () => {
    if (ratingsLoaded.current) return;
    ratingsLoaded.current = true;
    setUserRatingsLoading(true);
    try {
      const { data, error } = await supabase
        .from('generation_ratings')
        .select(`
          id,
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
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: UserRatingRecord[] = (data || []).map((row: any) => {
        const reasons: string[] = (row.generation_rating_reasons || [])
          .map((rr: any) => {
            const translations = rr.reason?.rating_feedback_reason_translations || [];
            const enTrans = translations.find((t: any) => t.language_code === 'en');
            return enTrans?.label || null;
          })
          .filter(Boolean);

        return {
          id: row.id,
          created_at: row.created_at,
          rating: row.rating,
          comment: row.comment,
          reasons,
          workflow_name: row.generation?.workflow?.name_en || 'Unknown',
          output_image_url: row.generation?.output_image_url || null,
        };
      });

      setUserRatings(mapped);
    } catch {
      // non-critical
    } finally {
      setUserRatingsLoading(false);
    }
  }, [userId]);

  const topUpCredits = useCallback(async (amount: number, description: string, metadata?: Record<string, any>) => {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      const currentCredits = profile.credits || 0;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ credits: currentCredits + amount })
        .eq('id', userId);

      if (updateError) throw updateError;

      const { error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          amount,
          type: 'topup',
          description,
          ...(metadata ? { metadata } : {}),
        });

      if (txError) throw txError;

      await fetchUser();
      await fetchStats();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [userId, fetchUser, fetchStats]);

  const toggleTestUser = useCallback(async (isTestUser: boolean) => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ is_test_user: isTestUser })
        .eq('id', userId);

      if (updateError) throw updateError;
      await fetchUser();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [userId, fetchUser]);

  const refresh = useCallback(() => {
    fetchUser();
    fetchStats();
    generationsOffset.current = 0;
    fetchGenerations(0);
  }, [fetchUser, fetchStats, fetchGenerations]);

  // Re-fetch transactions when filter changes (only if already loaded)
  useEffect(() => {
    if (transactionsLoaded.current) {
      fetchTransactions();
    }
  }, [transactionFilter]);

  // Initial load
  useEffect(() => {
    fetchUser();
    fetchStats();
    generationsOffset.current = 0;
    fetchGenerations(0);
  }, [userId]);

  return {
    user,
    userLoading,
    userError,
    stats,
    statsLoading,
    generations,
    generationsLoading,
    hasMoreGenerations,
    loadMoreGenerations,
    transactions,
    transactionsLoading,
    transactionFilter,
    setTransactionFilter,
    fetchTransactions,
    purchasedWorkflows,
    purchasedWorkflowsLoading,
    fetchPurchasedWorkflows,
    topUpCredits,
    toggleTestUser,
    refresh,
    financials,
    financialsLoading,
    generationCosts,
    fetchUserFinancials,
    userRatings,
    userRatingsLoading,
    fetchUserRatings,
  };
};
