import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Plus, Search, Settings, ShieldCheck, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AddAdminModal from '../components/AddAdminModal';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import Layout from '../components/Layout';
import PermissionEditor from '../components/PermissionEditor';
import { useToast } from '../components/ToastProvider';
import {
  AdminUser,
  createEmptyPermissionMap,
  PermissionMap,
  permissionsToMap,
} from '../constants/permissions';
import { useAuth } from '../context/AuthContext';
import { useAdmins } from '../hooks/useAdmins';

const AdminsPage: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  const { admins, loading, error, addAdmin, updatePermissions, removeAdmin, searchUsers } = useAdmins();
  const { success, error: toastError } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
  const [editPermissions, setEditPermissions] = useState<PermissionMap>(createEmptyPermissionMap());
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const filteredAdmins = admins.filter((admin) =>
    (admin.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (admin.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = async (userId: string, permissions: PermissionMap) => {
    const result = await addAdmin(userId, permissions);
    if (result.success) {
      success('Admin added successfully');
    } else {
      toastError(result.error || 'Failed to add admin');
    }
    return result;
  };

  const handleEditClick = (admin: AdminUser) => {
    setEditingAdmin(admin);
    setEditPermissions(permissionsToMap(admin.permissions));
  };

  const handleSavePermissions = async () => {
    if (!editingAdmin) return;
    setSavingPermissions(true);
    const result = await updatePermissions(editingAdmin.id, editPermissions);
    if (result.success) {
      success('Permissions updated successfully');
      setEditingAdmin(null);
    } else {
      toastError(result.error || 'Failed to update permissions');
    }
    setSavingPermissions(false);
  };

  const handleDeleteClick = (admin: AdminUser) => {
    setAdminToDelete(admin);
  };

  const handleConfirmDelete = async () => {
    if (!adminToDelete) return;
    setIsDeleting(true);
    const result = await removeAdmin(adminToDelete.id);
    if (result.success) {
      success('Admin removed successfully');
    } else {
      toastError(result.error || 'Failed to remove admin');
    }
    setIsDeleting(false);
    setAdminToDelete(null);
  };

  const getPermissionSummary = (admin: AdminUser): string => {
    if (admin.is_super_admin) return 'Full Access';
    const viewCount = admin.permissions.filter((p) => p.can_view).length;
    return `${viewCount}/7 sections`;
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-indigo-500" />
              Admins
            </h1>
            <p className="text-white/40 mt-1">Manage administrators and their permissions</p>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            Add Admin
          </button>
        </div>

        {/* Search */}
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
          />
        </div>

        {/* Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading admins...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading admins: {error}</p>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No admins found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Admin</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Permissions</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {filteredAdmins.map((admin) => (
                      <motion.tr
                        key={admin.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <Link to={`/users/${admin.user_id}`} className="block hover:text-indigo-400 transition-colors">
                            <p className="text-white font-medium">{admin.name || 'No Name'}</p>
                            <p className="text-white/40 text-sm">{admin.email || '—'}</p>
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          {admin.is_super_admin ? (
                            <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs rounded-full px-3 py-1 font-semibold">
                              Super Admin
                            </span>
                          ) : (
                            <span className="bg-white/5 border border-white/10 text-white/60 text-xs rounded-full px-3 py-1">
                              Admin
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {admin.is_super_admin ? (
                            <span className="text-indigo-400 text-sm font-medium">Full Access</span>
                          ) : (
                            <span className="text-white/40 text-sm">{getPermissionSummary(admin)}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {!admin.is_super_admin && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleEditClick(admin)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                title="Edit Permissions"
                              >
                                <Settings className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(admin)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                                title="Remove Admin"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Admin Modal */}
      <AddAdminModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAdd}
        searchUsers={searchUsers}
      />

      {/* Edit Permissions Modal */}
      <AnimatePresence>
        {editingAdmin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-lg bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
            >
              <div className="flex justify-between items-center p-6 border-b border-white/5">
                <div>
                  <h3 className="text-xl font-bold text-white">Edit Permissions</h3>
                  <p className="text-white/40 text-sm mt-0.5">{editingAdmin.name || editingAdmin.email || 'Admin'}</p>
                </div>
                <button
                  onClick={() => setEditingAdmin(null)}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <PermissionEditor
                  permissions={editPermissions}
                  onChange={setEditPermissions}
                />
              </div>
              <div className="p-6 border-t border-white/5">
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setEditingAdmin(null)}
                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={savingPermissions}
                    className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                  >
                    {savingPermissions ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <DeleteConfirmationModal
        isOpen={!!adminToDelete}
        onClose={() => setAdminToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        title="Remove Admin"
        message={`Are you sure you want to remove "${adminToDelete?.name || adminToDelete?.email || 'this admin'}" as an administrator? They will lose all admin permissions.`}
      />
    </Layout>
  );
};

export default AdminsPage;
