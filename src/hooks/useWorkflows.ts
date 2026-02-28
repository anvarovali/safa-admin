import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface Workflow {
  id: string;
  // name: kept for DB compatibility but mapped to name_en in UI
  names: { en: string; uz: string }; 
  description: string | null; // kept for DB compatibility
  category_id: string | null;
  subcategory_id: string | null;
  before_image_url: string | null;
  after_image_url: string | null;
  reference_image_url: string | null;
  workflow_type_id: string | null;
  price: number;
  is_active: boolean;
  is_coming_soon: boolean;
  is_public: boolean;
  created_at: string;
  // Join fields
  category?: { names: { en: string; uz: string } };
  subcategory?: { names: { en: string; uz: string } };
  enabled_models?: { id: string; cost: number }[];
}

export const useWorkflows = () => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkflows = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('workflows')
        .select(`
          *,
          categories(
            id,
            category_translations(language_code, name)
          ),
          subcategories(
            id,
            subcategory_translations(language_code, name)
          ),
          workflow_ai_models(ai_model_id, generation_cost)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = data.map((w: any) => {
        // Format category names
        const categoryNames = { en: '', uz: '' };
        if (w.categories?.category_translations) {
          w.categories.category_translations.forEach((t: any) => {
            if (t.language_code === 'en') categoryNames.en = t.name;
            if (t.language_code === 'uz') categoryNames.uz = t.name;
          });
        }

        // Format subcategory names
        const subcategoryNames = { en: '', uz: '' };
        if (w.subcategories?.subcategory_translations) {
          w.subcategories.subcategory_translations.forEach((t: any) => {
            if (t.language_code === 'en') subcategoryNames.en = t.name;
            if (t.language_code === 'uz') subcategoryNames.uz = t.name;
          });
        }

        return {
          ...w,
          names: {
            en: w.name_en || w.name,
            uz: w.name_uz || w.name
          },
          workflow_type_id: w.workflow_type_id || null,
          category: { names: categoryNames },
          subcategory: { names: subcategoryNames },
          enabled_models: (w.workflow_ai_models || []).map((m: any) => ({
            id: m.ai_model_id,
            cost: m.generation_cost || 0
          }))
        };
      });

      setWorkflows(formattedData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createWorkflow = useCallback(async (
    workflowData: Partial<Workflow> & { names: { en: string; uz: string } },
    modelConfigs: { id: string; cost: number }[],
    workflow_type_id: string,
  ) => {
    // Legacy support: Fill 'name' with English name, 'description' with empty string
    const dbPayload = {
      ...workflowData,
      name: workflowData.names.en,
      name_en: workflowData.names.en,
      name_uz: workflowData.names.uz,
      description: '', // Legacy field empty
      workflow_type_id,
    };
    // Remove the 'names' object from payload as it's not a DB column
    delete (dbPayload as any).names;

    const { data: workflow, error: wError } = await supabase
      .from('workflows')
      .insert([dbPayload])
      .select()
      .single();

    if (wError) throw wError;

    // 1. Link AI Models with specific costs
    if (modelConfigs.length > 0) {
      const modelLinks = modelConfigs.map(config => ({
        workflow_id: workflow.id,
        ai_model_id: config.id,
        generation_cost: config.cost
      }));
      const { error: mError } = await supabase.from('workflow_ai_models').insert(modelLinks);
      if (mError) throw mError;
    }

    // 2. Fetch step templates from the selected workflow type
    const { data: stepTemplates, error: stError } = await supabase
      .from('workflow_type_step_templates')
      .select('*')
      .eq('workflow_type_id', workflow_type_id)
      .order('step_order', { ascending: true });
    if (stError) throw stError;

    // 3. Fetch input templates from the selected workflow type
    const { data: inputTemplates, error: itError } = await supabase
      .from('workflow_type_input_templates')
      .select('*')
      .eq('workflow_type_id', workflow_type_id)
      .order('sort_order', { ascending: true });
    if (itError) throw itError;

    // 4. Clone step templates into workflow_steps
    if (stepTemplates && stepTemplates.length > 0) {
      const steps = stepTemplates.map(template => {
        const stepConfig = { ...(template.config || {}) };

        // Inject reference image URL for any step that uses a reference image
        if ((stepConfig.image_source === 'reference' || stepConfig.image_source === 'garment_and_reference') && workflow.reference_image_url) {
          stepConfig.predefined_reference_image_url = workflow.reference_image_url;
        }

        return {
          workflow_id: workflow.id,
          step_type: template.step_type,
          step_order: template.step_order,
          config: stepConfig,
        };
      });
      const { error: sError } = await supabase.from('workflow_steps').insert(steps);
      if (sError) {
        console.error('Failed to insert workflow steps:', sError);
        throw sError;
      }
    }

    // 5. Clone input templates into workflow_inputs + translations
    if (inputTemplates && inputTemplates.length > 0) {
      const inputs = inputTemplates.map(template => ({
        workflow_id: workflow.id,
        param_key: template.param_key,
        input_type: template.input_type,
        label: template.label,
        is_required: template.is_required,
        sort_order: template.sort_order,
        config: template.config || {},
      }));
      const { data: insertedInputs, error: iError } = await supabase
        .from('workflow_inputs')
        .insert(inputs)
        .select('id, label');
      if (iError) {
        console.error('Failed to insert workflow inputs:', iError);
        throw iError;
      }

      // Create workflow_input_translations for EN/UZ
      if (insertedInputs && insertedInputs.length > 0) {
        const translations = insertedInputs.flatMap(input => [
          { workflow_input_id: input.id, language_code: 'en', label: input.label },
          { workflow_input_id: input.id, language_code: 'uz', label: input.label },
        ]);
        const { error: tError } = await supabase.from('workflow_input_translations').insert(translations);
        if (tError) console.error('Failed to insert input translations:', tError);
      }
    }

    await fetchWorkflows();
    return workflow;
  }, []);

  const updateWorkflow = async (id: string, updates: Partial<Workflow> & { names?: { en: string; uz: string } }, modelConfigs?: { id: string; cost: number }[]) => {
    const dbPayload: any = { ...updates };
    
    if (updates.names) {
      dbPayload.name = updates.names.en; // Legacy support
      dbPayload.name_en = updates.names.en;
      dbPayload.name_uz = updates.names.uz;
      delete dbPayload.names;
    }
    
    // Ensure description is empty string if not provided (or kept as is)
    // Actually, we decided to write empty string, but for updates we might just want to leave it if we are not touching it, 
    // BUT the task says "remove the description field, we dont need it", so we should overwrite it to empty string if we can, or just ignore it.
    // The instruction says "write empty string in the db".
    if (dbPayload.description === undefined) {
      dbPayload.description = ''; 
    }

    const { error: uError } = await supabase
      .from('workflows')
      .update(dbPayload)
      .eq('id', id);

    if (uError) throw uError;

    if (modelConfigs) {
      // Refresh model links with specific costs
      await supabase.from('workflow_ai_models').delete().eq('workflow_id', id);
      if (modelConfigs.length > 0) {
        const modelLinks = modelConfigs.map(config => ({
          workflow_id: id,
          ai_model_id: config.id,
          generation_cost: config.cost
        }));
        await supabase.from('workflow_ai_models').insert(modelLinks);
      }
    }

    fetchWorkflows();
  };

  const deleteWorkflow = async (id: string) => {
    // Relying on database cascade deletion for related records (workflow_ai_models, workflow_inputs, workflow_steps)
    // If cascade is not enabled, these should be deleted first.
    const { error } = await supabase
      .from('workflows')
      .delete()
      .eq('id', id);

    if (error) throw error;
    await fetchWorkflows();
  };

  const bulkUpdatePriceByType = async (workflowTypeId: string, newPrice: number) => {
    const { error } = await supabase
      .from('workflows')
      .update({ price: newPrice })
      .eq('workflow_type_id', workflowTypeId);

    if (error) throw error;
    await fetchWorkflows();
  };

  const getUniqueBeforeImages = async () => {
    const { data, error } = await supabase
      .from('workflows')
      .select('before_image_url')
      .not('before_image_url', 'is', null);
    
    if (error) throw error;
    
    // Get unique non-null URLs
    const urls = Array.from(new Set(data.map(w => w.before_image_url))).filter(Boolean) as string[];
    return urls;
  };

  const createWorkflowFromAcceptedItem = useCallback(async (batchId: string, itemId: string): Promise<string> => {
    // 1. Fetch batch (including workflow_type_id)
    const { data: batch, error: batchError } = await supabase
      .from('workflow_batches')
      .select('name_en, name_uz, price, reference_image_url, model_configs, workflow_type_id')
      .eq('id', batchId)
      .single();
    if (batchError) throw batchError;

    // 2. Fetch item
    const { data: item, error: itemError } = await supabase
      .from('workflow_batch_items')
      .select('before_image_url, after_image_url, subcategory_id, category_id')
      .eq('id', itemId)
      .single();
    if (itemError) throw itemError;

    const typeId = batch.workflow_type_id;

    // 3. Create workflow row
    const { data: workflow, error: wError } = await supabase
      .from('workflows')
      .insert([{
        name: batch.name_en,
        name_en: batch.name_en,
        name_uz: batch.name_uz,
        description: '',
        price: batch.price,
        before_image_url: item.before_image_url,
        after_image_url: item.after_image_url,
        reference_image_url: batch.reference_image_url,
        thumbnail_url: item.after_image_url || item.before_image_url,
        category_id: item.category_id,
        subcategory_id: item.subcategory_id,
        is_active: true,
        is_coming_soon: false,
        is_public: false,
        workflow_type_id: typeId,
      }])
      .select()
      .single();
    if (wError) throw wError;

    // 4. Fetch step templates from the batch's workflow type
    const { data: stepTemplates, error: stError } = await supabase
      .from('workflow_type_step_templates')
      .select('*')
      .eq('workflow_type_id', typeId)
      .order('step_order', { ascending: true });
    if (stError) throw stError;

    // 5. Clone step templates into workflow_steps
    if (stepTemplates && stepTemplates.length > 0) {
      const steps = stepTemplates.map(template => {
        const stepConfig = { ...(template.config || {}) };

        // Inject reference image URL for any step that uses a reference image
        if ((stepConfig.image_source === 'reference' || stepConfig.image_source === 'garment_and_reference') && batch.reference_image_url) {
          stepConfig.predefined_reference_image_url = batch.reference_image_url;
        }

        return {
          workflow_id: workflow.id,
          step_type: template.step_type,
          step_order: template.step_order,
          config: stepConfig,
        };
      });
      const { error: sError } = await supabase.from('workflow_steps').insert(steps);
      if (sError) throw sError;
    }

    // 6. Fetch input templates from the batch's workflow type
    const { data: inputTemplates, error: itError } = await supabase
      .from('workflow_type_input_templates')
      .select('*')
      .eq('workflow_type_id', typeId)
      .order('sort_order', { ascending: true });
    if (itError) throw itError;

    // 7. Clone input templates into workflow_inputs + translations
    if (inputTemplates && inputTemplates.length > 0) {
      const inputs = inputTemplates.map(template => ({
        workflow_id: workflow.id,
        param_key: template.param_key,
        input_type: template.input_type,
        label: template.label,
        is_required: template.is_required,
        sort_order: template.sort_order,
        config: template.config || {},
      }));
      const { data: insertedInputs, error: iError } = await supabase
        .from('workflow_inputs')
        .insert(inputs)
        .select('id, label');
      if (iError) throw iError;

      // Create workflow_input_translations for EN/UZ
      if (insertedInputs && insertedInputs.length > 0) {
        const translations = insertedInputs.flatMap(input => [
          { workflow_input_id: input.id, language_code: 'en', label: input.label },
          { workflow_input_id: input.id, language_code: 'uz', label: input.label },
        ]);
        const { error: tError } = await supabase.from('workflow_input_translations').insert(translations);
        if (tError) console.error('Failed to insert input translations:', tError);
      }
    }

    // 8. Link AI models with costs from DB (prefer per-type defaults, fallback to global)
    const { data: aiModels, error: amError } = await supabase.from('ai_models').select('*');
    if (amError) throw amError;

    // Fetch per-type model cost defaults
    const { data: typeModelDefaults } = await supabase
      .from('workflow_type_ai_model_defaults')
      .select('ai_model_id, default_generation_cost')
      .eq('workflow_type_id', typeId);
    const typeModelCostMap = new Map<string, number>();
    if (typeModelDefaults) {
      for (const d of typeModelDefaults) {
        typeModelCostMap.set(d.ai_model_id, d.default_generation_cost);
      }
    }

    if (aiModels && aiModels.length > 0) {
      const modelLinks = aiModels.map((model: any) => ({
        workflow_id: workflow.id,
        ai_model_id: model.id,
        generation_cost: typeModelCostMap.get(model.id) ?? model.generation_cost ?? 5,
      }));
      const { error: mError } = await supabase.from('workflow_ai_models').insert(modelLinks);
      if (mError) throw mError;
    }

    return workflow.id;
  }, []);

  useEffect(() => {
    fetchWorkflows();
  }, []);

  return { workflows, loading, error, createWorkflow, updateWorkflow, deleteWorkflow, bulkUpdatePriceByType, getUniqueBeforeImages, createWorkflowFromAcceptedItem, refresh: fetchWorkflows };
};
