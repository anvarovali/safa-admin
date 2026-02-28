import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { fetchTestUserIds, buildNotInFilter } from '../lib/testUsers';

export type TimeRange = '7d' | '30d' | '90d' | 'all';

export interface FinancialSummary {
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  avgProfitPerUser: number;
  avgCostPerGeneration: number;
  paidRevenue: number;
  giftLoss: number;
  gptCost: number;
  kieCost: number;
  batchCost: number;
  purchaseRevenue: number;
  testUserCost: number;
}

export interface UserProfitability {
  user_id: string;
  name: string;
  email: string | null;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  generation_count: number;
  is_test_user: boolean;
}

export interface GenerationCostRow {
  row_type: 'generation' | 'purchase';
  generation_id: string;
  created_at: string;
  user_id: string;
  user_name: string;
  workflow_name: string;
  gpt_model_name: string;
  kie_model_name: string;
  gpt_cost: number;
  kie_cost: number;
  total_cost: number;
  credit_cost: number;
  charged_usd: number;
  profit: number;
  is_test_user: boolean;
}

type SortDirection = 'asc' | 'desc';

function getStartDate(timeRange: TimeRange): string | null {
  if (timeRange === 'all') return null;
  const now = new Date();
  const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  now.setDate(now.getDate() - days);
  return now.toISOString();
}

export const useFinancials = (timeRange: TimeRange, pageSize: number = 10) => {
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [perUserData, setPerUserData] = useState<UserProfitability[]>([]);
  const [perGenerationData, setPerGenerationData] = useState<GenerationCostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [perUserPage, setPerUserPage] = useState(0);
  const [perUserSort, setPerUserSort] = useState<{ field: keyof UserProfitability; dir: SortDirection }>({ field: 'profit', dir: 'desc' });
  const [perUserTotal, setPerUserTotal] = useState(0);

  const [perGenPage, setPerGenPage] = useState(0);
  const [perGenSort, setPerGenSort] = useState<{ field: keyof GenerationCostRow; dir: SortDirection }>({ field: 'created_at', dir: 'desc' });
  const [perGenTotal, setPerGenTotal] = useState(0);


  const fetchSummary = useCallback(async () => {
    const startDate = getStartDate(timeRange);
    const testUserIds = await fetchTestUserIds();
    const notIn = buildNotInFilter(testUserIds);

    // Fetch revenue from topup transactions
    let txQuery = supabase
      .from('transactions')
      .select('amount, metadata')
      .eq('type', 'topup');
    if (startDate) txQuery = txQuery.gte('created_at', startDate);
    if (notIn) txQuery = txQuery.not('user_id', 'in', notIn);
    const { data: txData, error: txError } = await txQuery;
    if (txError) throw txError;

    let paidRevenue = 0;
    let giftLoss = 0;

    for (const tx of txData || []) {
      const meta = tx.metadata as Record<string, any> | null;
      const creditType = meta?.credit_type;
      if (creditType === 'paid') {
        const usdAmount = parseFloat(meta?.usd_amount || '0');
        paidRevenue += usdAmount;
      } else if (creditType === 'gift') {
        const giftValueUzs = parseFloat(meta?.gift_value_uzs || '0');
        // Get exchange rate — use current rate as approximation
        const { data: rateData } = await supabase
          .from('exchange_rates')
          .select('uzs_per_usd')
          .order('rate_date', { ascending: false })
          .limit(1)
          .single();
        const rate = rateData?.uzs_per_usd || 12800;
        giftLoss += giftValueUzs / rate;
      }
    }

    // Fetch ALL generation IDs (including test users for cost tracking)
    let allGenQuery = supabase
      .from('generations')
      .select('id, user_id');
    if (startDate) allGenQuery = allGenQuery.gte('created_at', startDate);
    const { data: allGenData } = await allGenQuery;
    const allGens = allGenData || [];

    // Split into test vs non-test generation IDs
    const testUserIdSet = new Set(testUserIds);
    const allGenIds = allGens.map((g) => g.id);
    const testGenIds = new Set(allGens.filter((g) => testUserIdSet.has(g.user_id)).map((g) => g.id));

    // Fetch generation costs in batches for ALL gen IDs
    let gptCost = 0;
    let kieCost = 0;
    let testUserGptCost = 0;
    let testUserKieCost = 0;

    for (let i = 0; i < allGenIds.length; i += 500) {
      const batch = allGenIds.slice(i, i + 500);
      const { data: costData, error: costError } = await supabase
        .from('generation_costs')
        .select('generation_id, step_type, cost_usd')
        .in('generation_id', batch);
      if (costError) throw costError;
      for (const row of costData || []) {
        const isTest = testGenIds.has(row.generation_id);
        if (row.step_type === 'gpt') {
          gptCost += Number(row.cost_usd);
          if (isTest) testUserGptCost += Number(row.cost_usd);
        } else if (row.step_type === 'kie') {
          kieCost += Number(row.cost_usd);
          if (isTest) testUserKieCost += Number(row.cost_usd);
        }
      }
    }

    const testUserCost = testUserGptCost + testUserKieCost;
    const generationCount = allGenIds.length;

    // Batch costs from workflow_batch_items
    let batchCost = 0;
    let batchQuery = supabase
      .from('workflow_batch_items')
      .select('step_results');
    if (startDate) batchQuery = batchQuery.gte('created_at', startDate);
    const { data: batchData } = await batchQuery;
    for (const item of batchData || []) {
      const stepResults = item.step_results as Record<string, any> | null;
      const costs = stepResults?._costs as Array<{ cost_usd: number }> | undefined;
      if (costs) {
        for (const c of costs) {
          batchCost += Number(c.cost_usd || 0);
        }
      }
    }

    // Fetch purchase transactions and sum precomputed charged_usd from metadata
    let purchaseQuery = supabase
      .from('transactions')
      .select('metadata')
      .eq('type', 'purchase')
      .lt('amount', 0);
    if (startDate) purchaseQuery = purchaseQuery.gte('created_at', startDate);
    if (notIn) purchaseQuery = purchaseQuery.not('user_id', 'in', notIn);
    const { data: purchaseData } = await purchaseQuery;

    let purchaseRevenue = 0;
    for (const tx of purchaseData || []) {
      const meta = tx.metadata as Record<string, any> | null;
      purchaseRevenue += Number(meta?.charged_usd || 0);
    }

    const totalRevenue = paidRevenue;
    const totalCost = gptCost + kieCost + batchCost;
    const netProfit = totalRevenue - totalCost - giftLoss;

    // Count unique users for avg profit
    let userCountQuery = supabase
      .from('transactions')
      .select('user_id')
      .eq('type', 'topup');
    if (startDate) userCountQuery = userCountQuery.gte('created_at', startDate);
    if (notIn) userCountQuery = userCountQuery.not('user_id', 'in', notIn);
    const { data: userIds } = await userCountQuery;
    const uniqueUsers = new Set(userIds?.map((u) => u.user_id) || []).size;

    const avgProfitPerUser = uniqueUsers > 0 ? netProfit / uniqueUsers : 0;
    const avgCostPerGeneration = generationCount > 0 ? totalCost / generationCount : 0;

    setSummary({
      totalRevenue,
      totalCost,
      netProfit,
      avgProfitPerUser,
      avgCostPerGeneration,
      paidRevenue,
      giftLoss,
      gptCost,
      kieCost,
      batchCost,
      purchaseRevenue,
      testUserCost,
    });
  }, [timeRange]);

  const fetchPerUserData = useCallback(async () => {
    const startDate = getStartDate(timeRange);
    const testUserIds = await fetchTestUserIds();
    const notIn = buildNotInFilter(testUserIds);

    // Get all profiles (including test users)
    const { data: profiles, error: profError } = await supabase
      .from('profiles')
      .select('id, name, email, is_test_user');
    if (profError) throw profError;

    // Get topup transactions grouped by user — revenue = paid topup usd_amount only
    let txQuery = supabase
      .from('transactions')
      .select('user_id, amount, metadata')
      .eq('type', 'topup');
    if (startDate) txQuery = txQuery.gte('created_at', startDate);
    if (notIn) txQuery = txQuery.not('user_id', 'in', notIn);
    const { data: txData } = await txQuery;

    // Get generation costs grouped by user (via generations table) — include test users
    let genQuery = supabase
      .from('generations')
      .select('id, user_id');
    if (startDate) genQuery = genQuery.gte('created_at', startDate);
    const { data: genData } = await genQuery;

    const genIds = genData?.map((g) => g.id) || [];
    const costsByGen: Record<string, number> = {};
    if (genIds.length > 0) {
      // Fetch in batches of 500
      for (let i = 0; i < genIds.length; i += 500) {
        const batch = genIds.slice(i, i + 500);
        const { data: costData } = await supabase
          .from('generation_costs')
          .select('generation_id, cost_usd')
          .in('generation_id', batch);
        for (const c of costData || []) {
          costsByGen[c.generation_id] = (costsByGen[c.generation_id] || 0) + Number(c.cost_usd);
        }
      }
    }

    // Map user -> generations
    const userGenMap: Record<string, { count: number; cost: number }> = {};
    for (const g of genData || []) {
      if (!userGenMap[g.user_id]) userGenMap[g.user_id] = { count: 0, cost: 0 };
      userGenMap[g.user_id].count++;
      userGenMap[g.user_id].cost += costsByGen[g.id] || 0;
    }

    // Map user -> revenue (paid topup usd_amount only)
    const userRevMap: Record<string, number> = {};
    for (const tx of txData || []) {
      const meta = tx.metadata as Record<string, any> | null;
      if (meta?.credit_type === 'paid') {
        userRevMap[tx.user_id] = (userRevMap[tx.user_id] || 0) + parseFloat(meta?.usd_amount || '0');
      }
    }

    // Build per-user rows
    const rows: UserProfitability[] = (profiles || [])
      .map((p) => {
        const revenue = userRevMap[p.id] || 0;
        const cost = userGenMap[p.id]?.cost || 0;
        const profit = revenue - cost;
        const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
        const generation_count = userGenMap[p.id]?.count || 0;
        return {
          user_id: p.id,
          name: p.name || 'Unknown',
          email: p.email || null,
          revenue,
          cost,
          profit,
          margin,
          generation_count,
          is_test_user: p.is_test_user || false,
        };
      })
      .filter((r) => r.revenue > 0 || r.cost > 0 || r.generation_count > 0);

    // Sort
    rows.sort((a, b) => {
      const aVal = a[perUserSort.field];
      const bVal = b[perUserSort.field];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return perUserSort.dir === 'desc' ? bVal - aVal : aVal - bVal;
      }
      const aStr = String(aVal);
      const bStr = String(bVal);
      return perUserSort.dir === 'desc' ? bStr.localeCompare(aStr) : aStr.localeCompare(bStr);
    });

    setPerUserTotal(rows.length);
    setPerUserData(rows.slice(perUserPage * pageSize, (perUserPage + 1) * pageSize));
  }, [timeRange, perUserPage, perUserSort, pageSize]);

  const fetchPerGenerationData = useCallback(async () => {
    const startDate = getStartDate(timeRange);
    const testUserIds = await fetchTestUserIds();
    const notIn = buildNotInFilter(testUserIds);

    // Fetch generations with costs — include test users
    let genQuery = supabase
      .from('generations')
      .select('id, created_at, user_id, workflow_id, credit_cost')
      .order('created_at', { ascending: perGenSort.dir === 'asc' });
    if (startDate) genQuery = genQuery.gte('created_at', startDate);
    const { data: genData, error: genError } = await genQuery;
    if (genError) throw genError;

    const genIds = (genData || []).map((g) => g.id);

    // Fetch all costs for these generations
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

    // Only keep generations that have costs
    const genWithCosts = (genData || []).filter((g) => costMap[g.id]);

    // Fetch user names and workflow names
    const userIds = [...new Set(genWithCosts.map((g) => g.user_id))];
    const workflowIds = [...new Set(genWithCosts.map((g) => g.workflow_id))];

    const userNameMap: Record<string, string> = {};
    const userIsTestMap: Record<string, boolean> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, name, is_test_user')
        .in('id', userIds);
      for (const p of profiles || []) {
        userNameMap[p.id] = p.name || 'Unknown';
        userIsTestMap[p.id] = p.is_test_user || false;
      }
    }

    const workflowNameMap: Record<string, string> = {};
    if (workflowIds.length > 0) {
      const { data: workflows } = await supabase
        .from('workflows')
        .select('id, name')
        .in('id', workflowIds);
      for (const w of workflows || []) workflowNameMap[w.id] = w.name || 'Unknown';
    }

    // Build generation ID -> charged_usd map from deduction transactions
    const genChargedUsdMap: Record<string, number> = {};
    if (genIds.length > 0) {
      // Fetch generation deduction transactions with metadata
      // Description format is "Generation {id}"
      let deductQuery = supabase
        .from('transactions')
        .select('description, metadata')
        .eq('type', 'generation');
      if (startDate) deductQuery = deductQuery.gte('created_at', startDate);
      if (notIn) deductQuery = deductQuery.not('user_id', 'in', notIn);
      const { data: deductData } = await deductQuery;

      for (const tx of deductData || []) {
        const meta = tx.metadata as Record<string, any> | null;
        if (meta?.charged_usd == null) continue;
        // Parse generation ID from description "Generation {uuid}"
        const genId = tx.description?.replace('Generation ', '');
        if (genId) {
          genChargedUsdMap[genId] = Number(meta.charged_usd) || 0;
        }
      }
    }

    const rows: GenerationCostRow[] = genWithCosts.map((g) => {
      const costs = costMap[g.id] || { gpt: 0, kie: 0, gpt_model: '', kie_model: '' };
      const creditCost = Number(g.credit_cost) || 0;
      const isTestUser = userIsTestMap[g.user_id] || false;
      const chargedUsd = isTestUser ? 0 : (genChargedUsdMap[g.id] || 0);
      const totalCost = costs.gpt + costs.kie;
      return {
        row_type: 'generation' as const,
        generation_id: g.id,
        created_at: g.created_at,
        user_id: g.user_id,
        user_name: userNameMap[g.user_id] || 'Unknown',
        workflow_name: workflowNameMap[g.workflow_id] || 'Unknown',
        gpt_model_name: costs.gpt_model,
        kie_model_name: costs.kie_model,
        gpt_cost: costs.gpt,
        kie_cost: costs.kie,
        total_cost: totalCost,
        credit_cost: creditCost,
        charged_usd: chargedUsd,
        profit: chargedUsd - totalCost,
        is_test_user: isTestUser,
      };
    });

    // Fetch purchase transactions with precomputed charged_usd
    let purchaseTxQuery = supabase
      .from('transactions')
      .select('id, user_id, amount, description, metadata, created_at')
      .eq('type', 'purchase')
      .lt('amount', 0);
    if (startDate) purchaseTxQuery = purchaseTxQuery.gte('created_at', startDate);
    if (notIn) purchaseTxQuery = purchaseTxQuery.not('user_id', 'in', notIn);
    const { data: purchaseTxData } = await purchaseTxQuery;

    if (purchaseTxData && purchaseTxData.length > 0) {
      // Fetch user names for purchase users not already in the map
      const purchaseUserIds = [...new Set(purchaseTxData.map((tx) => tx.user_id))].filter((id) => !userNameMap[id]);
      if (purchaseUserIds.length > 0) {
        const { data: purchaseProfiles } = await supabase
          .from('profiles')
          .select('id, name, is_test_user')
          .in('id', purchaseUserIds);
        for (const p of purchaseProfiles || []) {
          userNameMap[p.id] = p.name || 'Unknown';
          userIsTestMap[p.id] = p.is_test_user || false;
        }
      }

      // Resolve workflow names from purchase descriptions containing UUIDs
      const uuidRegex = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
      const purchaseWorkflowIds = [...new Set(
        purchaseTxData
          .map((tx) => tx.description?.match(uuidRegex)?.[1])
          .filter((id): id is string => !!id && !workflowNameMap[id])
      )];
      if (purchaseWorkflowIds.length > 0) {
        const { data: purchaseWorkflows } = await supabase
          .from('workflows')
          .select('id, name')
          .in('id', purchaseWorkflowIds);
        for (const w of purchaseWorkflows || []) workflowNameMap[w.id] = w.name || 'Unknown';
      }

      for (const tx of purchaseTxData) {
        const credits = Math.abs(Number(tx.amount) || 0);
        const meta = tx.metadata as Record<string, any> | null;
        const chargedUsd = Number(meta?.charged_usd || 0);
        const descUuid = tx.description?.match(uuidRegex)?.[1];
        const resolvedName = descUuid ? workflowNameMap[descUuid] || tx.description || 'Workflow Purchase' : tx.description || 'Workflow Purchase';
        rows.push({
          row_type: 'purchase',
          generation_id: tx.id,
          created_at: tx.created_at,
          user_id: tx.user_id,
          user_name: userNameMap[tx.user_id] || 'Unknown',
          workflow_name: resolvedName,
          gpt_model_name: '',
          kie_model_name: '',
          gpt_cost: 0,
          kie_cost: 0,
          total_cost: 0,
          credit_cost: credits,
          charged_usd: chargedUsd,
          profit: chargedUsd,
          is_test_user: userIsTestMap[tx.user_id] || false,
        });
      }
    }

    // Sort
    rows.sort((a, b) => {
      const aVal = a[perGenSort.field];
      const bVal = b[perGenSort.field];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return perGenSort.dir === 'desc' ? bVal - aVal : aVal - bVal;
      }
      return perGenSort.dir === 'desc'
        ? String(bVal).localeCompare(String(aVal))
        : String(aVal).localeCompare(String(bVal));
    });

    setPerGenTotal(rows.length);
    setPerGenerationData(rows.slice(perGenPage * pageSize, (perGenPage + 1) * pageSize));
  }, [timeRange, perGenPage, perGenSort, pageSize]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchSummary(), fetchPerUserData(), fetchPerGenerationData()]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchSummary, fetchPerUserData, fetchPerGenerationData]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    summary,
    perUserData,
    perGenerationData,
    loading,
    error,
    perUserPage,
    setPerUserPage,
    perUserSort,
    setPerUserSort,
    perUserTotal,
    perUserTotalPages: Math.ceil(perUserTotal / pageSize),
    perGenPage,
    setPerGenPage,
    perGenSort,
    setPerGenSort,
    perGenTotal,
    perGenTotalPages: Math.ceil(perGenTotal / pageSize),
    refresh: fetchAll,
  };
};
