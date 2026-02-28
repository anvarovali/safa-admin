import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface StepTemplate {
  id: string;
  step_order: number;
  step_type: 'gpt_prompt_generation' | 'imagen_generate' | 'gpt_question_generation';
  config: Record<string, any>;
}

export interface InputTemplate {
  id: string;
  input_type: string;
  label: string;
  param_key: string;
  is_required: boolean;
  sort_order: number;
  config: Record<string, any> | null;
}

export interface AIModelDefault {
  ai_model_id: string;
  default_generation_cost: number;
}

export interface WorkflowType {
  id: string;
  slug: string;
  names: { en: string; uz: string };
  descriptions: { en: string; uz: string };
  is_active: boolean;
  sort_order: number;
  step_templates: StepTemplate[];
  input_templates: InputTemplate[];
  workflow_count: number;
  default_purchase_price: number;
  ai_model_defaults: AIModelDefault[];
}

export const useWorkflowTypes = () => {
  const [types, setTypes] = useState<WorkflowType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTypes = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rawTypes, error: typesError } = await supabase
        .from('workflow_types')
        .select(`
          id,
          slug,
          is_active,
          sort_order,
          default_purchase_price,
          workflow_type_translations (
            language_code,
            name,
            description
          ),
          workflow_type_step_templates (
            id,
            step_order,
            step_type,
            config
          ),
          workflow_type_input_templates (
            id,
            input_type,
            label,
            param_key,
            is_required,
            sort_order,
            config
          ),
          workflow_type_ai_model_defaults (
            ai_model_id,
            default_generation_cost
          )
        `)
        .order('sort_order', { ascending: true });

      if (typesError) throw typesError;

      // Fetch workflow counts grouped by workflow_type_id
      const { data: workflowCounts, error: countError } = await supabase
        .from('workflows')
        .select('workflow_type_id');

      if (countError) throw countError;

      const countMap: Record<string, number> = {};
      for (const row of workflowCounts || []) {
        if (row.workflow_type_id) {
          countMap[row.workflow_type_id] = (countMap[row.workflow_type_id] || 0) + 1;
        }
      }

      const formattedTypes: WorkflowType[] = (rawTypes || []).map((t: any) => {
        const names = { en: '', uz: '' };
        const descriptions = { en: '', uz: '' };
        (t.workflow_type_translations || []).forEach((tr: any) => {
          if (tr.language_code === 'en') {
            names.en = tr.name || '';
            descriptions.en = tr.description || '';
          }
          if (tr.language_code === 'uz') {
            names.uz = tr.name || '';
            descriptions.uz = tr.description || '';
          }
        });

        const step_templates = (t.workflow_type_step_templates || [])
          .sort((a: any, b: any) => a.step_order - b.step_order)
          .map((s: any) => ({
            id: s.id,
            step_order: s.step_order,
            step_type: s.step_type,
            config: s.config || {},
          }));

        const input_templates = (t.workflow_type_input_templates || [])
          .sort((a: any, b: any) => a.sort_order - b.sort_order)
          .map((inp: any) => ({
            id: inp.id,
            input_type: inp.input_type,
            label: inp.label,
            param_key: inp.param_key,
            is_required: inp.is_required,
            sort_order: inp.sort_order,
            config: inp.config,
          }));

        const ai_model_defaults: AIModelDefault[] = (t.workflow_type_ai_model_defaults || []).map((d: any) => ({
          ai_model_id: d.ai_model_id,
          default_generation_cost: d.default_generation_cost ?? 0,
        }));

        return {
          id: t.id,
          slug: t.slug,
          names,
          descriptions,
          is_active: t.is_active,
          sort_order: t.sort_order,
          step_templates,
          input_templates,
          workflow_count: countMap[t.id] || 0,
          default_purchase_price: t.default_purchase_price ?? 0,
          ai_model_defaults,
        };
      });

      setTypes(formattedTypes);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createType = useCallback(async (data: {
    slug: string;
    names: { en: string; uz: string };
    descriptions: { en: string; uz: string };
    is_active: boolean;
    sort_order: number;
    step_templates: Omit<StepTemplate, 'id'>[];
    input_templates: Omit<InputTemplate, 'id'>[];
  }) => {
    try {
      // Insert workflow_types row
      const { data: newType, error: typeError } = await supabase
        .from('workflow_types')
        .insert({
          slug: data.slug,
          is_active: data.is_active,
          sort_order: data.sort_order,
        })
        .select()
        .single();
      if (typeError) throw typeError;

      const typeId = newType.id;

      // Insert translations
      const translations = [
        { workflow_type_id: typeId, language_code: 'en', name: data.names.en, description: data.descriptions.en },
        { workflow_type_id: typeId, language_code: 'uz', name: data.names.uz, description: data.descriptions.uz },
      ];
      const { error: transError } = await supabase
        .from('workflow_type_translations')
        .insert(translations);
      if (transError) throw transError;

      // Insert step templates
      if (data.step_templates.length > 0) {
        const steps = data.step_templates.map((s) => ({
          workflow_type_id: typeId,
          step_order: s.step_order,
          step_type: s.step_type,
          config: s.config,
        }));
        const { error: stepsError } = await supabase
          .from('workflow_type_step_templates')
          .insert(steps);
        if (stepsError) throw stepsError;
      }

      // Insert input templates
      if (data.input_templates.length > 0) {
        const inputs = data.input_templates.map((inp) => ({
          workflow_type_id: typeId,
          input_type: inp.input_type,
          label: inp.label,
          param_key: inp.param_key,
          is_required: inp.is_required,
          sort_order: inp.sort_order,
          config: inp.config,
        }));
        const { error: inputsError } = await supabase
          .from('workflow_type_input_templates')
          .insert(inputs);
        if (inputsError) throw inputsError;
      }

      await fetchTypes();
      return { success: true, id: typeId };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [fetchTypes]);

  const updateType = useCallback(async (id: string, data: {
    slug: string;
    names: { en: string; uz: string };
    descriptions: { en: string; uz: string };
    is_active: boolean;
    sort_order: number;
    step_templates: Omit<StepTemplate, 'id'>[];
    input_templates: Omit<InputTemplate, 'id'>[];
  }) => {
    try {
      // Update workflow_types row
      const { error: typeError } = await supabase
        .from('workflow_types')
        .update({
          slug: data.slug,
          is_active: data.is_active,
          sort_order: data.sort_order,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (typeError) throw typeError;

      // Upsert translations
      const translations = [
        { workflow_type_id: id, language_code: 'en', name: data.names.en, description: data.descriptions.en },
        { workflow_type_id: id, language_code: 'uz', name: data.names.uz, description: data.descriptions.uz },
      ];
      for (const trans of translations) {
        const { error: transError } = await supabase
          .from('workflow_type_translations')
          .upsert(trans, { onConflict: 'workflow_type_id,language_code' });
        if (transError) throw transError;
      }

      // Delete + recreate step templates
      const { error: delStepsError } = await supabase
        .from('workflow_type_step_templates')
        .delete()
        .eq('workflow_type_id', id);
      if (delStepsError) throw delStepsError;

      if (data.step_templates.length > 0) {
        const steps = data.step_templates.map((s) => ({
          workflow_type_id: id,
          step_order: s.step_order,
          step_type: s.step_type,
          config: s.config,
        }));
        const { error: stepsError } = await supabase
          .from('workflow_type_step_templates')
          .insert(steps);
        if (stepsError) throw stepsError;
      }

      // Delete + recreate input templates
      const { error: delInputsError } = await supabase
        .from('workflow_type_input_templates')
        .delete()
        .eq('workflow_type_id', id);
      if (delInputsError) throw delInputsError;

      if (data.input_templates.length > 0) {
        const inputs = data.input_templates.map((inp) => ({
          workflow_type_id: id,
          input_type: inp.input_type,
          label: inp.label,
          param_key: inp.param_key,
          is_required: inp.is_required,
          sort_order: inp.sort_order,
          config: inp.config,
        }));
        const { error: inputsError } = await supabase
          .from('workflow_type_input_templates')
          .insert(inputs);
        if (inputsError) throw inputsError;
      }

      await fetchTypes();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [fetchTypes]);

  const deleteType = useCallback(async (id: string) => {
    try {
      // Check if any workflows reference this type
      const { data: workflows, error: checkError } = await supabase
        .from('workflows')
        .select('id')
        .eq('workflow_type_id', id)
        .limit(1);
      if (checkError) throw checkError;

      if (workflows && workflows.length > 0) {
        return { success: false, error: 'Cannot delete: this type is used by existing workflows. Deactivate it instead.' };
      }

      const { error: deleteError } = await supabase
        .from('workflow_types')
        .delete()
        .eq('id', id);
      if (deleteError) throw deleteError;

      await fetchTypes();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [fetchTypes]);

  const toggleActive = useCallback(async (id: string, is_active: boolean) => {
    try {
      const { error: toggleError } = await supabase
        .from('workflow_types')
        .update({ is_active, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (toggleError) throw toggleError;

      await fetchTypes();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [fetchTypes]);

  const updatePricingDefaults = useCallback(async (
    typeId: string,
    purchasePrice: number,
    modelDefaults: AIModelDefault[],
  ) => {
    try {
      // Update default_purchase_price on workflow_types
      const { error: upError } = await supabase
        .from('workflow_types')
        .update({ default_purchase_price: purchasePrice, updated_at: new Date().toISOString() })
        .eq('id', typeId);
      if (upError) throw upError;

      // Delete existing model defaults for this type
      const { error: delError } = await supabase
        .from('workflow_type_ai_model_defaults')
        .delete()
        .eq('workflow_type_id', typeId);
      if (delError) throw delError;

      // Insert new model defaults
      if (modelDefaults.length > 0) {
        const rows = modelDefaults.map((d) => ({
          workflow_type_id: typeId,
          ai_model_id: d.ai_model_id,
          default_generation_cost: d.default_generation_cost,
        }));
        const { error: insError } = await supabase
          .from('workflow_type_ai_model_defaults')
          .insert(rows);
        if (insError) throw insError;
      }

      await fetchTypes();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [fetchTypes]);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  return { types, loading, error, createType, updateType, deleteType, toggleActive, updatePricingDefaults, refresh: fetchTypes };
};
