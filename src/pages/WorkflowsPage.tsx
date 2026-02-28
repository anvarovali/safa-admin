import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ClipboardCheck, DollarSign, Edit2, Layout as LayoutIcon, Loader2, Plus, Search, Trash2, Workflow as WorkflowIcon, X } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import Layout from '../components/Layout';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { useWorkflowBatches } from '../hooks/useWorkflowBatches';
import { useWorkflows, Workflow } from '../hooks/useWorkflows';
import { useWorkflowTypes } from '../hooks/useWorkflowTypes';

const WorkflowsPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('workflows', 'manage');
  const { workflows, loading, error, updateWorkflow, deleteWorkflow, bulkUpdatePriceByType } = useWorkflows();
  const { reviewCount } = useWorkflowBatches();
  const { types: workflowTypes } = useWorkflowTypes();
  const { success, error: toastError } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Delete state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [workflowToDelete, setWorkflowToDelete] = useState<Workflow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Bulk price update state
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
  const [bulkPriceTypeId, setBulkPriceTypeId] = useState('');
  const [bulkPriceValue, setBulkPriceValue] = useState('');
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  const handleCreateNew = () => {
    navigate('/workflows/new');
  };

  const handleEdit = (id: string) => {
    navigate(`/workflows/edit/${id}`);
  };

  const handleDeleteClick = (workflow: Workflow) => {
    setWorkflowToDelete(workflow);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!workflowToDelete) return;
    
    setIsDeleting(true);
    try {
      await deleteWorkflow(workflowToDelete.id);
      success('Workflow deleted successfully');
      setIsDeleteModalOpen(false);
    } catch (err: any) {
      toastError(err.message || 'Failed to delete workflow');
    } finally {
      setIsDeleting(false);
      setWorkflowToDelete(null);
    }
  };

  const toggleActive = async (workflow: Workflow) => {
    try {
      await updateWorkflow(workflow.id, { is_active: !workflow.is_active });
      success(`Workflow ${workflow.is_active ? 'deactivated' : 'activated'}`);
    } catch (err: any) {
      toastError(err.message || 'Failed to update workflow');
    }
  };

  const handleImageError = (id: string) => {
    setImageErrors(prev => ({ ...prev, [id]: true }));
  };

  const handleBulkPriceUpdate = async () => {
    if (!bulkPriceTypeId) {
      toastError('Please select a workflow type');
      return;
    }
    const price = parseFloat(bulkPriceValue);
    if (isNaN(price) || price < 0) {
      toastError('Please enter a valid price');
      return;
    }
    setIsBulkUpdating(true);
    try {
      await bulkUpdatePriceByType(bulkPriceTypeId, price);
      const typeName = workflowTypes.find(t => t.id === bulkPriceTypeId)?.names.en ?? 'Unknown';
      success(`Updated price to $${price} for all "${typeName}" workflows`);
      setIsBulkPriceModalOpen(false);
      setBulkPriceTypeId('');
      setBulkPriceValue('');
    } catch (err: any) {
      toastError(err.message || 'Failed to bulk update prices');
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const bulkAffectedCount = bulkPriceTypeId
    ? workflows.filter(w => w.workflow_type_id === bulkPriceTypeId).length
    : 0;

  const typeMap = Object.fromEntries(workflowTypes.map(t => [t.id, t]));

  const filteredWorkflows = workflows.filter(w =>
    (w.names?.en || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-rose-500/10 rounded-lg">
                <WorkflowIcon className="w-5 h-5 text-rose-500" />
              </div>
              <h1 className="text-3xl font-bold text-white tracking-tight">Workflows</h1>
            </div>
            <p className="text-white/40 max-w-lg">
              Manage your AI generation templates, pricing tiers, and visibility.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {canManage && (
              <button
                onClick={() => { setIsBulkPriceModalOpen(true); setBulkPriceTypeId(''); setBulkPriceValue(''); }}
                className="px-5 py-3 bg-white/5 border border-white/10 text-white/60 font-semibold rounded-2xl hover:bg-white/10 hover:text-white transition-all duration-300 flex items-center justify-center gap-2 active:scale-95"
              >
                <DollarSign className="w-5 h-5" />
                <span>Bulk Price</span>
              </button>
            )}
            {canManage && (
              <button
                onClick={() => navigate('/workflows/review')}
                className="relative px-5 py-3 bg-white/5 border border-white/10 text-white/60 font-semibold rounded-2xl hover:bg-white/10 hover:text-white transition-all duration-300 flex items-center justify-center gap-2 active:scale-95"
              >
                <ClipboardCheck className="w-5 h-5" />
                <span>Review</span>
                {reviewCount > 0 && (
                  <span className="ml-1 px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-xs font-bold">
                    {reviewCount}
                  </span>
                )}
              </button>
            )}
            {canManage && (
              <button
                onClick={handleCreateNew}
                className="group relative px-6 py-3 bg-white text-black font-semibold rounded-2xl hover:bg-neutral-200 transition-all duration-300 flex items-center justify-center gap-2 overflow-hidden shadow-[0_0_20px_rgba(255,255,255,0.1)] active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <Plus className="w-5 h-5" />
                <span>Add Workflow</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-rose-500 transition-colors" />
            <input
              type="text"
              placeholder="Search workflows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/40 transition-all"
            />
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
            <span className="text-white/40 text-sm">Total Workflows</span>
            <span className="text-2xl font-bold text-white tracking-tight">{workflows.length}</span>
          </div>
        </div>

        {/* Workflows Table */}
        <div className="relative group overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="px-6 py-4 text-sm font-semibold text-white/60">Workflow</th>
                  <th className="px-6 py-4 text-sm font-semibold text-white/60">Type</th>
                  <th className="px-6 py-4 text-sm font-semibold text-white/60">Category</th>
                  <th className="px-6 py-4 text-sm font-semibold text-white/60 text-center">Price</th>
                  <th className="px-6 py-4 text-sm font-semibold text-white/60 text-center">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-white/60 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-white/40">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin" />
                        <span>Loading workflows...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-rose-400">
                      <div className="flex flex-col items-center gap-3">
                        <AlertCircle className="w-10 h-10 opacity-50" />
                        <p className="font-semibold text-lg">Failed to load workflows</p>
                        <p className="text-sm opacity-60 max-w-sm">{error}</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredWorkflows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-white/40">
                      <LayoutIcon className="w-12 h-12 mx-auto mb-4 opacity-10" />
                      <p>No workflows found.</p>
                      {searchQuery && <p className="text-xs mt-1">Try a different search term</p>}
                    </td>
                  </tr>
                ) : (
                  filteredWorkflows.map((workflow) => (
                    <tr key={workflow.id} className="group/row hover:bg-white/[0.04] transition-all duration-300">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center overflow-hidden border border-white/10 shadow-inner group-hover/row:border-rose-500/30 transition-colors">
                            {(workflow.before_image_url && !imageErrors[workflow.id]) ? (
                              <img 
                                src={workflow.before_image_url} 
                                alt="" 
                                className="w-full h-full object-cover group-hover/row:scale-110 transition-transform duration-500" 
                                onError={() => handleImageError(workflow.id)}
                              />
                            ) : (
                              <WorkflowIcon className="w-6 h-6 text-white/20" />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-white group-hover/row:text-rose-400 transition-colors uppercase tracking-wider text-sm">
                              {workflow.names?.en}
                            </div>
                            {/* Description removed as requested */}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        {workflow.workflow_type_id && typeMap[workflow.workflow_type_id] ? (
                          <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded">
                            {typeMap[workflow.workflow_type_id].slug}
                          </span>
                        ) : (
                          <span className="text-xs text-white/20">—</span>
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <span className="text-white/80 font-medium">{workflow.category?.names.en || '-'}</span>
                          <span className="text-white/30 text-xs">{workflow.subcategory?.names.en || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="inline-flex items-center px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-sm font-bold border border-emerald-500/20">
                          ${workflow.price}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex justify-center">
                          {canManage ? (
                            <button
                              onClick={() => toggleActive(workflow)}
                              className={`relative w-12 h-6 rounded-full transition-all duration-500 focus:outline-none border border-white/10 ${
                                workflow.is_active ? 'bg-emerald-500/20' : 'bg-white/5'
                              }`}
                            >
                              <div
                                className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-all duration-500 shadow-lg ${
                                  workflow.is_active
                                    ? 'translate-x-6 bg-emerald-500 shadow-emerald-500/50'
                                    : 'translate-x-0 bg-white/20'
                                }`}
                              />
                            </button>
                          ) : (
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              workflow.is_active
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : 'bg-white/5 border border-white/10 text-white/40'
                            }`}>
                              {workflow.is_active ? 'Active' : 'Inactive'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        {canManage && (
                          <>
                            <button
                              onClick={() => handleEdit(workflow.id)}
                              className="p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-xl transition-all hover:scale-110 active:scale-90"
                              title="Edit Workflow"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(workflow)}
                              className="p-2 text-white/40 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all hover:scale-110 active:scale-90"
                              title="Delete Workflow"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Workflow"
        message={`Are you sure you want to delete "${workflowToDelete?.names?.en}"? This action cannot be undone.`}
        loading={isDeleting}
      />

      {/* Bulk Price Update Modal */}
      <AnimatePresence>
        {isBulkPriceModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setIsBulkPriceModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Bulk Update Purchase Price</h2>
                <button
                  onClick={() => setIsBulkPriceModalOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Workflow Type</label>
                  <select
                    value={bulkPriceTypeId}
                    onChange={(e) => setBulkPriceTypeId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50 transition-all appearance-none"
                  >
                    <option value="" className="bg-neutral-900 text-white/40">Select type...</option>
                    {workflowTypes.map(t => (
                      <option key={t.id} value={t.id} className="bg-neutral-900">
                        {t.names.en} ({t.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">New Price (credits)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={bulkPriceValue}
                      onChange={(e) => setBulkPriceValue(e.target.value)}
                      placeholder="0"
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50 transition-all placeholder:text-white/20"
                    />
                  </div>
                </div>

                {bulkPriceTypeId && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
                    <p className="text-sm text-amber-400">
                      This will update <span className="font-bold">{bulkAffectedCount}</span> workflow{bulkAffectedCount !== 1 ? 's' : ''} to the new price. This action cannot be undone.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setIsBulkPriceModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkPriceUpdate}
                  disabled={isBulkUpdating || !bulkPriceTypeId || !bulkPriceValue}
                  className="flex items-center gap-2 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isBulkUpdating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <DollarSign className="w-4 h-4" />
                  )}
                  Update All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default WorkflowsPage;
