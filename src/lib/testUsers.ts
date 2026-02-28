import { supabase } from './supabaseClient';

export async function fetchTestUserIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('is_test_user', true);

  if (error) throw error;
  return (data || []).map((row) => row.id);
}

export function buildNotInFilter(userIds: string[]): string | null {
  if (userIds.length === 0) return null;
  return `(${userIds.join(',')})`;
}
