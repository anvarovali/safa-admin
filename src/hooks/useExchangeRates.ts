import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface ExchangeRate {
  id: string;
  rate_date: string;
  uzs_per_usd: number;
  set_by: string | null;
  created_at: string;
  admin_name?: string;
}

export const useExchangeRates = () => {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('exchange_rates')
        .select('*')
        .order('rate_date', { ascending: false });

      if (fetchError) throw fetchError;
      setRates(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const getCurrentRate = useCallback((): ExchangeRate | null => {
    return rates.length > 0 ? rates[0] : null;
  }, [rates]);

  const addRate = useCallback(async (rateDate: string, uzsPerUsd: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id || null;

      const { data, error: upsertError } = await supabase
        .from('exchange_rates')
        .upsert(
          { rate_date: rateDate, uzs_per_usd: uzsPerUsd, set_by: userId },
          { onConflict: 'rate_date' }
        )
        .select()
        .single();

      if (upsertError) throw upsertError;

      setRates((prev) => {
        const filtered = prev.filter((r) => r.rate_date !== rateDate);
        return [data as ExchangeRate, ...filtered].sort(
          (a, b) => new Date(b.rate_date).getTime() - new Date(a.rate_date).getTime()
        );
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  return { rates, loading, error, getCurrentRate, addRate, refresh: fetchRates };
};
