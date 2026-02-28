import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, Edit2, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useWorkflowTypes } from '../hooks/useWorkflowTypes';
import { useNavigate } from 'react-router-dom';

const WorkflowTypesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('workflow_types', 'manage');
  const navigate = useNavigate();
  const { types, loading, error, deleteType, toggleActive } = useWorkflowTypes();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeToDelete, setTypeToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteClick = (type: any) => {
    setDeleteError(null);
    setTypeToDelete(type);
  };

  const handleConfirmDelete = async () => {
    if (!typeToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    const result = await deleteType(typeToDelete.id);
    if (result.success) {
      setTypeToDelete(null);
    } else {
      setDeleteError(result.error || 'Failed to delete workflow type.');
    }
    setIsDeleting(false);
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    await toggleActive(id, !currentActive);
  };

  const filteredTypes = types.filter(t =>
    t.names.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.names.uz.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Boxes className="w-8 h-8 text-indigo-500" />
              Workflow Types
            </h1>
            <p className="text-white/40 mt-1">Manage generation pipeline templates and configurations</p>
          </div>
          {canManage && (
            <button
              onClick={() => navigate('/workflow-types/new')}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
            >
              <Plus className="w-5 h-5" />
              Add Type
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
          <input
            type="text"
            placeholder="Search by name or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
          />
        </div>

        {/* Content Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading workflow types...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading workflow types: {error}</p>
            </div>
          ) : filteredTypes.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No workflow types found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Slug</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Name (EN)</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Name (UZ)</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Steps</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Inputs</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflows</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {filteredTypes.map((type) => (
                      <motion.tr
                        key={type.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-lg text-xs font-mono">
                            {type.slug}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-white">{type.names.en}</td>
                        <td className="px-6 py-4 text-white/80">{type.names.uz}</td>
                        <td className="px-6 py-4">
                          <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/60">
                            {type.step_templates.length}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/60">
                            {type.input_templates.length}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/60">
                            {type.workflow_count}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => canManage && handleToggleActive(type.id, type.is_active)}
                            disabled={!canManage}
                            className={`relative w-10 h-6 rounded-full transition-all duration-300 focus:outline-none ${
                              type.is_active ? 'bg-indigo-500' : 'bg-white/10'
                            } ${!canManage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <div
                              className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 shadow-sm ${
                                type.is_active ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {canManage && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => navigate(`/workflow-types/edit/${type.id}`)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(type)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                                title="Delete"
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

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {!!typeToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setTypeToDelete(null); setDeleteError(null); }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-6 h-6 text-red-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Delete Workflow Type</h3>
                  </div>
                </div>
                {typeToDelete.workflow_count > 0 ? (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                    <p className="text-red-400 text-sm">
                      Cannot delete "{typeToDelete.names?.en}" — it is used by {typeToDelete.workflow_count} workflow{typeToDelete.workflow_count !== 1 ? 's' : ''}. Deactivate it instead.
                    </p>
                  </div>
                ) : (
                  <p className="text-white/60 mb-6 leading-relaxed">
                    Are you sure you want to delete "{typeToDelete.names?.en}"? This will also delete all step and input templates. This action cannot be undone.
                  </p>
                )}
                {deleteError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                    <p className="text-red-400 text-sm">{deleteError}</p>
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    onClick={() => { setTypeToDelete(null); setDeleteError(null); }}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-medium transition-colors border border-white/5"
                  >
                    Cancel
                  </button>
                  {typeToDelete.workflow_count === 0 && (
                    <button
                      onClick={handleConfirmDelete}
                      disabled={isDeleting}
                      className="flex-1 px-4 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Deleting...</span>
                        </>
                      ) : (
                        'Delete'
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="h-1 w-full bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default WorkflowTypesPage;
