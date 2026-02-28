import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface Config {
  key: string;
  value: string;
  description?: string;
}

export const useConfigs = () => {
  const [configs, setConfigs] = useState<Config[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('configs')
        .select('key, value, description')
        .order('key');

      if (fetchError) throw fetchError;
      setConfigs(data ?? []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createConfig = useCallback(async (key: string, value: string, description?: string) => {
    try {
      const { error: insertError } = await supabase
        .from('configs')
        .insert({ key, value, description: description || null });

      if (insertError) throw insertError;

      setConfigs((prev) => [...prev, { key, value, description }].sort((a, b) => a.key.localeCompare(b.key)));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const deleteConfig = useCallback(async (key: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('configs')
        .delete()
        .eq('key', key);

      if (deleteError) throw deleteError;

      setConfigs((prev) => prev.filter((c) => c.key !== key));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateConfig = useCallback(async (key: string, newValue: string) => {
    try {
      const { error: updateError } = await supabase
        .from('configs')
        .update({ value: newValue })
        .eq('key', key);

      if (updateError) throw updateError;

      setConfigs((prev) =>
        prev.map((c) => (c.key === key ? { ...c, value: newValue, description: c.description } : c))
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  return { configs, loading, error, createConfig, deleteConfig, updateConfig, fetchConfigs };
};
