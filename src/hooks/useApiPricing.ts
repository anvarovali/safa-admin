import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface ApiPricingRow {
  id: string;
  model_name: string;
  input_price_per_1m: number;
  output_price_per_1m: number;
  cached_input_price_per_1m: number;
  effective_date: string;
}

export const useApiPricing = () => {
  const [pricing, setPricing] = useState<ApiPricingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPricing = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('api_pricing')
        .select('*')
        .order('effective_date', { ascending: false });

      if (fetchError) throw fetchError;
      setPricing(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const addPricing = useCallback(async (
    modelName: string,
    inputPrice: number,
    outputPrice: number,
    cachedPrice: number,
    effectiveDate: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error: insertError } = await supabase
        .from('api_pricing')
        .insert({
          model_name: modelName,
          input_price_per_1m: inputPrice,
          output_price_per_1m: outputPrice,
          cached_input_price_per_1m: cachedPrice,
          effective_date: effectiveDate,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      setPricing((prev) =>
        [data as ApiPricingRow, ...prev].sort(
          (a, b) => new Date(b.effective_date).getTime() - new Date(a.effective_date).getTime()
        )
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchPricing();
  }, [fetchPricing]);

  return { pricing, loading, error, addPricing, refresh: fetchPricing };
};
