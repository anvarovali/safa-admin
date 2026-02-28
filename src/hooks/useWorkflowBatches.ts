import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface WorkflowBatch {
  id: string;
  created_by: string;
  name_en: string;
  name_uz: string;
  price: number;
  reference_image_url: string | null;
  reference_storage_path: string | null;
  model_configs: any;
  workflow_type_id: string | null;
  status: 'processing' | 'review' | 'completed' | 'cancelled' | 'failed';
  total_items: number;
  completed_items: number;
  failed_items: number;
  created_at: string;
  updated_at: string;
}

export interface WorkflowBatchItem {
  id: string;
  batch_id: string;
  subcategory_id: string | null;
  category_id: string | null;
  status: 'pending' | 'queued' | 'generating' | 'review_ready' | 'failed' | 'accepted' | 'rejected';
  source_image_id: string | null;
  before_image_url: string | null;
  after_image_url: string | null;
  after_storage_path: string | null;
  error_message: string | null;
  retry_count: number;
  workflow_id: string | null;
  created_at: string;
  subcategory_name?: string;
  category_name?: string;
}

export interface CreateBatchData {
  name_en: string;
  name_uz: string;
  price: number;
  referenceFile: File;
  subcategoryIds: { id: string; category_id: string }[];
  model_configs: any;
  workflow_type_id: string;
}

const STORAGE_BUCKET = 'user-uploads';

const getFileExtension = (file: File): string => {
  const parts = file.name.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : 'jpg';
};

export const useWorkflowBatches = () => {
  const [batches, setBatches] = useState<WorkflowBatch[]>([]);
  const [batchItems, setBatchItems] = useState<Record<string, WorkflowBatchItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isInitialLoad = useRef(true);

  const fetchBatches = useCallback(async () => {
    if (isInitialLoad.current) {
      setLoading(true);
    }
    try {
      const { data, error: fetchError } = await supabase
        .from('workflow_batches')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setBatches((data || []) as WorkflowBatch[]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      isInitialLoad.current = false;
    }
  }, []);

  const fetchBatchItems = useCallback(async (batchId: string) => {
    try {
      const { data: items, error: itemsError } = await supabase
        .from('workflow_batch_items')
        .select('*')
        .eq('batch_id', batchId)
        .order('created_at', { ascending: true });

      if (itemsError) throw itemsError;

      const rows = items || [];

      // Fetch subcategory names separately
      const subcategoryIds = [...new Set(rows.map((r: any) => r.subcategory_id).filter(Boolean))];
      const subcategoryNameMap = new Map<string, string>();
      if (subcategoryIds.length > 0) {
        const { data: subTrans } = await supabase
          .from('subcategory_translations')
          .select('subcategory_id, name')
          .in('subcategory_id', subcategoryIds)
          .eq('language_code', 'en');
        for (const t of subTrans || []) {
          subcategoryNameMap.set(t.subcategory_id, t.name);
        }
      }

      // Fetch category names separately
      const categoryIds = [...new Set(rows.map((r: any) => r.category_id).filter(Boolean))];
      const categoryNameMap = new Map<string, string>();
      if (categoryIds.length > 0) {
        const { data: catTrans } = await supabase
          .from('category_translations')
          .select('category_id, name')
          .in('category_id', categoryIds)
          .eq('language_code', 'en');
        for (const t of catTrans || []) {
          categoryNameMap.set(t.category_id, t.name);
        }
      }

      const mapped: WorkflowBatchItem[] = rows.map((r: any) => ({
        ...r,
        subcategory_name: r.subcategory_id ? subcategoryNameMap.get(r.subcategory_id) || 'Unknown' : undefined,
        category_name: r.category_id ? categoryNameMap.get(r.category_id) || 'Unknown' : undefined,
      }));

      setBatchItems(prev => ({ ...prev, [batchId]: mapped }));
      return mapped;
    } catch (err: any) {
      setError(err.message);
      return [];
    }
  }, []);

  const createBatch = useCallback(async (data: CreateBatchData) => {
    // 1. Upload reference image to storage
    const ext = getFileExtension(data.referenceFile);
    const storagePath = `admin/batches/references/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, data.referenceFile);
    if (uploadError) throw uploadError;

    // 2. Get public URL
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);
    const referenceImageUrl = urlData.publicUrl;

    // 3. Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // 4. Insert batch row
    const { data: batch, error: batchError } = await supabase
      .from('workflow_batches')
      .insert({
        created_by: user.id,
        name_en: data.name_en,
        name_uz: data.name_uz,
        price: data.price,
        reference_image_url: referenceImageUrl,
        reference_storage_path: storagePath,
        model_configs: data.model_configs,
        workflow_type_id: data.workflow_type_id,
        total_items: data.subcategoryIds.length,
      })
      .select()
      .single();

    if (batchError) throw batchError;

    // 5. Insert batch items (one per subcategory)
    const itemRows = data.subcategoryIds.map(sub => ({
      batch_id: batch.id,
      subcategory_id: sub.id,
      category_id: sub.category_id,
    }));

    const { error: itemsError } = await supabase
      .from('workflow_batch_items')
      .insert(itemRows);
    if (itemsError) throw itemsError;

    // 6. Invoke edge function
    const { error: fnError } = await supabase.functions.invoke('process-admin-batch', {
      body: { batchId: batch.id, startConcurrent: true },
    });
    if (fnError) {
      console.error('Edge function invocation failed:', fnError);
      // Update batch status so it doesn't show "Processing" forever
      await supabase.from('workflow_batches').update({ status: 'failed' }).eq('id', batch.id);
      throw new Error(`Failed to start batch processing: ${fnError.message}. Ensure the process-admin-batch edge function is deployed.`);
    }

    await fetchBatches();
    return batch;
  }, [fetchBatches]);

  const checkAndCompleteBatch = async (batchId: string) => {
    const { data: items } = await supabase
      .from('workflow_batch_items')
      .select('status')
      .eq('batch_id', batchId);

    if (!items) return;

    const hasUnfinished = items.some(item =>
      ['pending', 'queued', 'generating', 'review_ready'].includes(item.status)
    );

    if (!hasUnfinished) {
      await supabase
        .from('workflow_batches')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', batchId);
    }
  };

  const acceptItem = useCallback(async (
    batchId: string,
    itemId: string,
    createWorkflowFromAcceptedItem: (batchId: string, itemId: string) => Promise<string>,
  ) => {
    // 1. Create workflow from accepted item
    const workflowId = await createWorkflowFromAcceptedItem(batchId, itemId);

    // 2. Update item status to accepted
    const { error: updateError } = await supabase
      .from('workflow_batch_items')
      .update({ status: 'accepted', workflow_id: workflowId })
      .eq('id', itemId);
    if (updateError) throw updateError;

    // Check if batch should auto-complete
    await checkAndCompleteBatch(batchId);

    // Refresh items
    await fetchBatchItems(batchId);
    await fetchBatches();
  }, [fetchBatchItems, fetchBatches]);

  const rejectItem = useCallback(async (batchId: string, itemId: string) => {
    const { error: updateError } = await supabase
      .from('workflow_batch_items')
      .update({ status: 'rejected' })
      .eq('id', itemId);
    if (updateError) throw updateError;

    // Check if batch should auto-complete
    await checkAndCompleteBatch(batchId);

    await fetchBatchItems(batchId);
    await fetchBatches();
  }, [fetchBatchItems, fetchBatches]);

  const acceptAllItems = useCallback(async (
    batchId: string,
    createWorkflowFromAcceptedItem: (batchId: string, itemId: string) => Promise<string>,
  ) => {
    // Get all review_ready items
    const { data: items } = await supabase
      .from('workflow_batch_items')
      .select('id')
      .eq('batch_id', batchId)
      .eq('status', 'review_ready');

    if (!items || items.length === 0) return;

    // Accept each item sequentially (each creates a workflow)
    for (const item of items) {
      const workflowId = await createWorkflowFromAcceptedItem(batchId, item.id);
      await supabase
        .from('workflow_batch_items')
        .update({ status: 'accepted', workflow_id: workflowId })
        .eq('id', item.id);
    }

    // Check and complete batch
    await checkAndCompleteBatch(batchId);
    await fetchBatchItems(batchId);
    await fetchBatches();
  }, [fetchBatchItems, fetchBatches]);

  const regenerateItem = useCallback(async (batchId: string, itemId: string) => {
    // Reset item status to pending, increment retry_count
    const { data: item } = await supabase
      .from('workflow_batch_items')
      .select('retry_count')
      .eq('id', itemId)
      .single();

    const { error: updateError } = await supabase
      .from('workflow_batch_items')
      .update({
        status: 'pending',
        retry_count: (item?.retry_count || 0) + 1,
        after_image_url: null,
        after_storage_path: null,
        error_message: null,
      })
      .eq('id', itemId);
    if (updateError) throw updateError;

    // Update batch status back to processing
    await supabase
      .from('workflow_batches')
      .update({ status: 'processing' })
      .eq('id', batchId);

    // Invoke edge function for single item
    const { error: fnError } = await supabase.functions.invoke('process-admin-batch', {
      body: { batchId, itemId },
    });
    if (fnError) console.error('Edge function invocation failed:', fnError);

    await fetchBatchItems(batchId);
    await fetchBatches();
  }, [fetchBatchItems, fetchBatches]);

  // Polling: auto-refresh while any batch is processing
  useEffect(() => {
    const hasProcessing = batches.some(b => b.status === 'processing');
    if (!hasProcessing) return;

    const interval = setInterval(async () => {
      await fetchBatches();
      // Also refresh items for processing batches
      for (const batch of batches) {
        if (batch.status === 'processing' || batch.status === 'review') {
          await fetchBatchItems(batch.id);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [batches, fetchBatches, fetchBatchItems]);

  // Initial load
  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  // Computed review count
  const reviewCount = batches.filter(b => b.status === 'review').length;

  return {
    batches,
    batchItems,
    loading,
    error,
    reviewCount,
    fetchBatches,
    fetchBatchItems,
    createBatch,
    acceptItem,
    rejectItem,
    acceptAllItems,
    regenerateItem,
  };
};
