import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface User {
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

export const useUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('id, name, phone_number, email, credits, created_at, app_version, device_model, os_version, last_active_at, is_test_user')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setUsers(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const topUpCredits = async (userId: string, amount: number, description: string, metadata?: Record<string, any>) => {
    try {
      // 1. Fetch current credits
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      const currentCredits = profile.credits || 0;

      // 2. Update credits
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ credits: currentCredits + amount })
        .eq('id', userId);

      if (updateError) throw updateError;

      // 3. Insert transaction record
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

      // 4. Refresh users list
      await fetchUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const toggleTestUser = async (userId: string, isTestUser: boolean) => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ is_test_user: isTestUser })
        .eq('id', userId);

      if (updateError) throw updateError;
      await fetchUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return { users, loading, error, refresh: fetchUsers, topUpCredits, toggleTestUser };
};
