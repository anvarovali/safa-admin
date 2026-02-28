import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface AIModel {
  id: string;
  name: string;
  model_id: string;
  generation_cost: number;
  kie_cost_usd: number;
}

export const useAIModels = () => {
  const [models, setModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchModels = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('ai_models')
        .select('*')
        .order('name');

      if (fetchError) throw fetchError;
      setModels(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createModel = useCallback(async (
    name: string,
    model_id: string,
    generation_cost: number,
    addToAllWorkflows: boolean,
    kie_cost_usd: number = 0
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error: insertError } = await supabase
        .from('ai_models')
        .insert({ name, model_id, generation_cost, kie_cost_usd })
        .select()
        .single();

      if (insertError) throw insertError;

      if (addToAllWorkflows) {
        const { data: workflows, error: wfError } = await supabase
          .from('workflows')
          .select('id');

        if (wfError) throw wfError;

        if (workflows && workflows.length > 0) {
          const rows = workflows.map((wf: { id: string }) => ({
            workflow_id: wf.id,
            ai_model_id: data.id,
            generation_cost,
          }));
          const { error: linkError } = await supabase
            .from('workflow_ai_models')
            .insert(rows);
          if (linkError) throw linkError;
        }
      }

      setModels((prev) => [...prev, data as AIModel].sort((a, b) => a.name.localeCompare(b.name)));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const deleteModel = useCallback(async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Safety check: find workflows where this is the only model
      const { data: linkedRows, error: linkErr } = await supabase
        .from('workflow_ai_models')
        .select('workflow_id')
        .eq('ai_model_id', id);

      if (linkErr) throw linkErr;

      if (linkedRows && linkedRows.length > 0) {
        const workflowIds = [...new Set(linkedRows.map((r: { workflow_id: string }) => r.workflow_id))];

        // For each linked workflow, check if it has other models
        const { data: allLinks, error: allLinksErr } = await supabase
          .from('workflow_ai_models')
          .select('workflow_id, ai_model_id')
          .in('workflow_id', workflowIds);

        if (allLinksErr) throw allLinksErr;

        // Group by workflow_id and check counts
        const workflowModelCounts = new Map<string, number>();
        for (const link of allLinks || []) {
          workflowModelCounts.set(link.workflow_id, (workflowModelCounts.get(link.workflow_id) || 0) + 1);
        }

        const soleWorkflows = workflowIds.filter((wfId) => (workflowModelCounts.get(wfId) || 0) <= 1);
        if (soleWorkflows.length > 0) {
          return {
            success: false,
            error: `Cannot delete: this is the only AI model on ${soleWorkflows.length} workflow(s). Add another model first.`,
          };
        }
      }

      const { error: deleteError } = await supabase
        .from('ai_models')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setModels((prev) => prev.filter((m) => m.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateModelCost = useCallback(async (
    id: string,
    newCost: number,
    updateAllWorkflows: boolean = false
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error: updateError } = await supabase
        .from('ai_models')
        .update({ generation_cost: newCost, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (updateError) throw updateError;

      if (updateAllWorkflows) {
        const { error: bulkError } = await supabase
          .from('workflow_ai_models')
          .update({ generation_cost: newCost })
          .eq('ai_model_id', id);

        if (bulkError) throw bulkError;
      }

      setModels((prev) =>
        prev.map((m) => (m.id === id ? { ...m, generation_cost: newCost } : m))
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateKieCost = useCallback(async (
    id: string,
    newKieCostUsd: number
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error: updateError } = await supabase
        .from('ai_models')
        .update({ kie_cost_usd: newKieCostUsd, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (updateError) throw updateError;

      setModels((prev) =>
        prev.map((m) => (m.id === id ? { ...m, kie_cost_usd: newKieCostUsd } : m))
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const bulkUpdateGenerationCostsByType = useCallback(async (
    workflowTypeId: string,
    modelPrices: { ai_model_id: string; cost: number }[]
  ): Promise<{ success: boolean; updatedCount: number; error?: string }> => {
    try {
      // Fetch all workflow IDs for the given type
      const { data: workflows, error: wfError } = await supabase
        .from('workflows')
        .select('id')
        .eq('workflow_type_id', workflowTypeId);

      if (wfError) throw wfError;
      if (!workflows || workflows.length === 0) {
        return { success: true, updatedCount: 0 };
      }

      const workflowIds = workflows.map((w: { id: string }) => w.id);
      let totalUpdated = 0;

      // For each model price, batch-update in chunks of 100
      for (const mp of modelPrices) {
        for (let i = 0; i < workflowIds.length; i += 100) {
          const chunk = workflowIds.slice(i, i + 100);
          const { error: updateError } = await supabase
            .from('workflow_ai_models')
            .update({ generation_cost: mp.cost })
            .eq('ai_model_id', mp.ai_model_id)
            .in('workflow_id', chunk);

          if (updateError) throw updateError;
        }
        totalUpdated += workflowIds.length;
      }

      return { success: true, updatedCount: totalUpdated };
    } catch (err: any) {
      return { success: false, updatedCount: 0, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  return { models, loading, error, createModel, deleteModel, updateModelCost, updateKieCost, bulkUpdateGenerationCostsByType, refresh: fetchModels };
};
