import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Action,
  createEmptyPermissionMap,
  createFullPermissionMap,
  PermissionMap,
  permissionsToMap,
  Resource,
} from '../constants/permissions';
import { supabase } from '../lib/supabaseClient';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  isSuperAdmin: boolean;
  adminId: string | null;
  permissions: PermissionMap;
  hasPermission: (resource: Resource, action: Action) => boolean;
  refreshPermissions: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<PermissionMap>(createEmptyPermissionMap());
  const [loading, setLoading] = useState<boolean>(true);

  const MASTER_UUID = import.meta.env.VITE_MASTER_UUID;

  const fetchPermissions = useCallback(async (currentAdminId: string) => {
    const { data, error } = await supabase
      .from('admin_permissions')
      .select('id, admin_id, resource, can_view, can_manage')
      .eq('admin_id', currentAdminId);

    if (error) {
      console.error('Failed to fetch permissions:', error.message);
      setPermissions(createEmptyPermissionMap());
      return;
    }

    setPermissions(permissionsToMap(data ?? []));
  }, []);

  const handleSession = useCallback(async (currentSession: Session | null) => {
    setSession(currentSession);
    const currentUser = currentSession?.user ?? null;
    setUser(currentUser);

    if (!currentUser) {
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setAdminId(null);
      setPermissions(createEmptyPermissionMap());
      setLoading(false);
      return;
    }

    // Look up admin_users table
    const { data: adminRow, error } = await supabase
      .from('admin_users')
      .select('id, is_super_admin')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (error) {
      console.error('Failed to check admin status:', error.message);
    }

    if (!adminRow) {
      // No row in admin_users — check MASTER_UUID fallback
      if (currentUser.id === MASTER_UUID) {
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setAdminId(null);
        setPermissions(createFullPermissionMap());
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setAdminId(null);
        setPermissions(createEmptyPermissionMap());
        console.warn('Unauthorized access attempt by non-admin user.');
        await supabase.auth.signOut();
      }
      setLoading(false);
      return;
    }

    // Admin row found
    setIsAdmin(true);
    setIsSuperAdmin(adminRow.is_super_admin);
    setAdminId(adminRow.id);

    if (adminRow.is_super_admin) {
      setPermissions(createFullPermissionMap());
    } else {
      await fetchPermissions(adminRow.id);
    }

    setLoading(false);
  }, [MASTER_UUID, fetchPermissions]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => subscription.unsubscribe();
  }, [handleSession]);

  const hasPermission = useCallback((resource: Resource, action: Action): boolean => {
    if (isSuperAdmin) return true;
    const perm = permissions[resource];
    if (!perm) return false;
    if (action === 'view') return perm.can_view;
    if (action === 'manage') return perm.can_manage;
    return false;
  }, [isSuperAdmin, permissions]);

  const refreshPermissions = useCallback(async () => {
    if (!adminId) return;
    if (isSuperAdmin) {
      setPermissions(createFullPermissionMap());
      return;
    }
    await fetchPermissions(adminId);
  }, [adminId, isSuperAdmin, fetchPermissions]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAdmin,
      loading,
      signOut,
      isSuperAdmin,
      adminId,
      permissions,
      hasPermission,
      refreshPermissions,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
