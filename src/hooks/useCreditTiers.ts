import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface CreditTier {
  id: string;
  name: string;
  uzs_price: number;
  credit_amount: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const useCreditTiers = () => {
  const [tiers, setTiers] = useState<CreditTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTiers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('credit_tiers')
        .select('*')
        .order('sort_order');

      if (fetchError) throw fetchError;
      setTiers(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const activeTiers = tiers.filter((t) => t.is_active);

  const createTier = useCallback(async (
    name: string,
    uzsPrice: number,
    creditAmount: number
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const maxSort = tiers.reduce((max, t) => Math.max(max, t.sort_order), 0);
      const { data, error: insertError } = await supabase
        .from('credit_tiers')
        .insert({
          name,
          uzs_price: uzsPrice,
          credit_amount: creditAmount,
          sort_order: maxSort + 1,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      setTiers((prev) => [...prev, data as CreditTier].sort((a, b) => a.sort_order - b.sort_order));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [tiers]);

  const updateTier = useCallback(async (
    id: string,
    fields: Partial<Pick<CreditTier, 'name' | 'uzs_price' | 'credit_amount' | 'sort_order'>>
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error: updateError } = await supabase
        .from('credit_tiers')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      setTiers((prev) =>
        prev.map((t) => (t.id === id ? (data as CreditTier) : t)).sort((a, b) => a.sort_order - b.sort_order)
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const toggleTierActive = useCallback(async (
    id: string,
    isActive: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error: updateError } = await supabase
        .from('credit_tiers')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      setTiers((prev) => prev.map((t) => (t.id === id ? (data as CreditTier) : t)));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchTiers();
  }, [fetchTiers]);

  return { tiers, activeTiers, loading, error, createTier, updateTier, toggleTierActive, refresh: fetchTiers };
};
