import { useEffect, useState } from 'react';
import { AdminUser, PermissionMap, RESOURCES } from '../constants/permissions';
import { supabase } from '../lib/supabaseClient';

export const useAdmins = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      // Fetch admin_users
      const { data: adminRows, error: adminError } = await supabase
        .from('admin_users')
        .select('id, user_id, is_super_admin, created_at, created_by')
        .order('created_at', { ascending: true });

      if (adminError) throw adminError;

      if (!adminRows || adminRows.length === 0) {
        setAdmins([]);
        return;
      }

      // Fetch profiles for all admin user_ids
      const userIds = adminRows.map((a) => a.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, name, email, phone_number')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(
        (profiles || []).map((p: any) => [p.id, p])
      );

      // Fetch all permissions
      const adminIds = adminRows.map((a) => a.id);
      const { data: perms, error: permsError } = await supabase
        .from('admin_permissions')
        .select('id, admin_id, resource, can_view, can_manage')
        .in('admin_id', adminIds);

      if (permsError) throw permsError;

      // Group permissions by admin_id
      const permsByAdmin = new Map<string, any[]>();
      for (const p of perms || []) {
        const list = permsByAdmin.get(p.admin_id) || [];
        list.push(p);
        permsByAdmin.set(p.admin_id, list);
      }

      // Merge
      const merged: AdminUser[] = adminRows.map((row) => {
        const profile = profileMap.get(row.user_id);
        return {
          id: row.id,
          user_id: row.user_id,
          is_super_admin: row.is_super_admin,
          created_at: row.created_at,
          created_by: row.created_by,
          email: profile?.email ?? undefined,
          name: profile?.name ?? undefined,
          phone_number: profile?.phone_number ?? undefined,
          permissions: permsByAdmin.get(row.id) || [],
        };
      });

      setAdmins(merged);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addAdmin = async (userId: string, permissions: PermissionMap) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const currentUserId = user?.id ?? null;

      const { data: newAdmin, error: insertError } = await supabase
        .from('admin_users')
        .insert({ user_id: userId, is_super_admin: false, created_by: currentUserId })
        .select()
        .single();

      if (insertError) throw insertError;

      // Insert permission rows
      const permRows = RESOURCES.map((resource) => ({
        admin_id: newAdmin.id,
        resource,
        can_view: permissions[resource].can_view,
        can_manage: permissions[resource].can_manage,
      }));

      const { error: permError } = await supabase
        .from('admin_permissions')
        .insert(permRows);

      if (permError) throw permError;

      await fetchAdmins();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updatePermissions = async (adminId: string, permissions: PermissionMap) => {
    try {
      // Delete existing permissions
      const { error: deleteError } = await supabase
        .from('admin_permissions')
        .delete()
        .eq('admin_id', adminId);

      if (deleteError) throw deleteError;

      // Insert new rows
      const permRows = RESOURCES.map((resource) => ({
        admin_id: adminId,
        resource,
        can_view: permissions[resource].can_view,
        can_manage: permissions[resource].can_manage,
      }));

      const { error: insertError } = await supabase
        .from('admin_permissions')
        .insert(permRows);

      if (insertError) throw insertError;

      await fetchAdmins();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const removeAdmin = async (adminId: string) => {
    try {
      const { error } = await supabase
        .from('admin_users')
        .delete()
        .eq('id', adminId);

      if (error) throw error;

      await fetchAdmins();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const searchUsers = async (query: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, email, phone_number')
        .or(`name.ilike.%${query}%,email.ilike.%${query}%`)
        .limit(20);

      if (error) throw error;

      // Filter out existing admins
      const adminUserIds = new Set(admins.map((a) => a.user_id));
      return (data || []).filter((u: any) => !adminUserIds.has(u.id));
    } catch {
      return [];
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  return { admins, loading, error, refresh: fetchAdmins, addAdmin, updatePermissions, removeAdmin, searchUsers };
};
