import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Cpu, DollarSign, Edit2, Layers, Loader2, Plus, Power, Save, Search, Settings, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { AIModel, useAIModels } from '../hooks/useAIModels';
import { useApiPricing } from '../hooks/useApiPricing';
import { Config, useConfigs } from '../hooks/useConfigs';
import { CreditTier, useCreditTiers } from '../hooks/useCreditTiers';
import { useExchangeRates } from '../hooks/useExchangeRates';
import { AIModelDefault, useWorkflowTypes, WorkflowType } from '../hooks/useWorkflowTypes';

const ConfigsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('configs', 'manage');
  const { configs, loading, error, createConfig, deleteConfig, updateConfig } = useConfigs();
  const { models, loading: modelsLoading, error: modelsError, createModel, deleteModel, updateModelCost, updateKieCost, bulkUpdateGenerationCostsByType } = useAIModels();
  const { tiers, loading: tiersLoading, error: tiersError, createTier, updateTier, toggleTierActive } = useCreditTiers();
  const { getCurrentRate } = useExchangeRates();
  const { pricing, loading: pricingLoading, error: pricingError, addPricing } = useApiPricing();
  const { types: workflowTypes, updatePricingDefaults } = useWorkflowTypes();
  const currentRate = getCurrentRate();

  const [searchTerm, setSearchTerm] = useState('');
  const [editingConfig, setEditingConfig] = useState<Config | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editingModel, setEditingModel] = useState<AIModel | null>(null);
  const [editCost, setEditCost] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // AI Model CRUD state
  const [showCreateModelModal, setShowCreateModelModal] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [newModelId, setNewModelId] = useState('');
  const [newModelCost, setNewModelCost] = useState('');
  const [showAddToWorkflowsConfirm, setShowAddToWorkflowsConfirm] = useState(false);
  const [pendingNewModel, setPendingNewModel] = useState<{ name: string; model_id: string; cost: number; kie_cost_usd: number } | null>(null);
  const [deletingModel, setDeletingModel] = useState<AIModel | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showUpdateWorkflowsConfirm, setShowUpdateWorkflowsConfirm] = useState(false);
  const [pendingCostUpdate, setPendingCostUpdate] = useState<{ id: string; name: string; cost: number } | null>(null);
  const [editKieCost, setEditKieCost] = useState('');
  const [newModelKieCost, setNewModelKieCost] = useState('');

  // Credit Tier CRUD state
  const [showCreateTierModal, setShowCreateTierModal] = useState(false);
  const [editingTier, setEditingTier] = useState<CreditTier | null>(null);
  const [newTierName, setNewTierName] = useState('');
  const [newTierUzsPrice, setNewTierUzsPrice] = useState('');
  const [newTierCredits, setNewTierCredits] = useState('');

  // API Pricing state
  const [showCreatePricingModal, setShowCreatePricingModal] = useState(false);
  const [newPricingModel, setNewPricingModel] = useState('');
  const [newPricingInput, setNewPricingInput] = useState('');
  const [newPricingOutput, setNewPricingOutput] = useState('');
  const [newPricingCached, setNewPricingCached] = useState('');
  const [newPricingDate, setNewPricingDate] = useState('');

  // Workflow Type Pricing Defaults state
  const [editingTypeDefaults, setEditingTypeDefaults] = useState<WorkflowType | null>(null);
  const [editTypePurchasePrice, setEditTypePurchasePrice] = useState('');
  const [editTypeModelCosts, setEditTypeModelCosts] = useState<Record<string, string>>({});

  // Bulk Update Generation Costs by Type state
  const [showBulkUpdateByTypeModal, setShowBulkUpdateByTypeModal] = useState(false);
  const [bulkSelectedTypeId, setBulkSelectedTypeId] = useState('');
  const [bulkModelPrices, setBulkModelPrices] = useState<Record<string, string>>({});
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleEdit = (config: Config) => {
    setEditingConfig(config);
    setEditValue(config.value);
  };

  const handleSave = async () => {
    if (!editingConfig) return;
    setSaving(true);
    const result = await updateConfig(editingConfig.key, editValue);
    setSaving(false);
    if (result.success) {
      showToast(`Config "${editingConfig.key}" updated successfully`, 'success');
      setEditingConfig(null);
    } else {
      showToast(result.error ?? 'Failed to update config', 'error');
    }
  };

  const handleClose = () => {
    setEditingConfig(null);
    setEditValue('');
  };

  const handleCreate = async () => {
    if (!newKey.trim()) {
      showToast('Key is required', 'error');
      return;
    }
    if (configs.some((c) => c.key === newKey.trim())) {
      showToast('Config key already exists', 'error');
      return;
    }
    setSaving(true);
    const result = await createConfig(newKey.trim(), newValue, newDescription || undefined);
    setSaving(false);
    if (result.success) {
      showToast(`Config "${newKey.trim()}" created`, 'success');
      setShowCreateModal(false);
      setNewKey('');
      setNewValue('');
      setNewDescription('');
    } else {
      showToast(result.error ?? 'Failed to create config', 'error');
    }
  };

  const handleDelete = async (key: string) => {
    setSaving(true);
    const result = await deleteConfig(key);
    setSaving(false);
    setDeletingKey(null);
    if (result.success) {
      showToast(`Config "${key}" deleted`, 'success');
    } else {
      showToast(result.error ?? 'Failed to delete config', 'error');
    }
  };

  const handleEditModel = (model: AIModel) => {
    setEditingModel(model);
    setEditCost(String(model.generation_cost ?? ''));
    setEditKieCost(String(model.kie_cost_usd ?? '0'));
  };

  const handleSaveModel = async () => {
    if (!editingModel) return;
    const cost = parseFloat(editCost);
    const kieCost = parseFloat(editKieCost);
    if (isNaN(cost) || cost < 0) {
      showToast('Please enter a valid generation cost', 'error');
      return;
    }
    if (isNaN(kieCost) || kieCost < 0) {
      showToast('Please enter a valid KIE cost', 'error');
      return;
    }

    // Update KIE cost if changed
    if (kieCost !== editingModel.kie_cost_usd) {
      const kieResult = await updateKieCost(editingModel.id, kieCost);
      if (!kieResult.success) {
        showToast(kieResult.error ?? 'Failed to update KIE cost', 'error');
        return;
      }
    }

    if (cost !== editingModel.generation_cost) {
      // Cost changed — ask about workflow propagation
      setPendingCostUpdate({ id: editingModel.id, name: editingModel.name, cost });
      setEditingModel(null);
      setEditCost('');
      setEditKieCost('');
      setShowUpdateWorkflowsConfirm(true);
    } else {
      // No change — just close
      if (kieCost !== editingModel.kie_cost_usd) {
        showToast(`KIE cost for "${editingModel.name}" updated`, 'success');
      }
      setEditingModel(null);
      setEditCost('');
      setEditKieCost('');
    }
  };

  const handleConfirmCostUpdate = async (updateAll: boolean) => {
    if (!pendingCostUpdate) return;
    setSaving(true);
    const result = await updateModelCost(pendingCostUpdate.id, pendingCostUpdate.cost, updateAll);
    setSaving(false);
    setShowUpdateWorkflowsConfirm(false);
    if (result.success) {
      showToast(`Model "${pendingCostUpdate.name}" cost updated successfully`, 'success');
    } else {
      showToast(result.error ?? 'Failed to update model cost', 'error');
    }
    setPendingCostUpdate(null);
  };

  const handleCloseModel = () => {
    setEditingModel(null);
    setEditCost('');
    setEditKieCost('');
  };

  const handleSubmitCreateModel = () => {
    if (!newModelName.trim() || !newModelId.trim()) {
      showToast('Model name and ID are required', 'error');
      return;
    }
    const cost = parseFloat(newModelCost);
    if (isNaN(cost) || cost < 0) {
      showToast('Please enter a valid cost', 'error');
      return;
    }
    const kieCost = parseFloat(newModelKieCost) || 0;
    setPendingNewModel({ name: newModelName.trim(), model_id: newModelId.trim(), cost, kie_cost_usd: kieCost });
    setShowCreateModelModal(false);
    setShowAddToWorkflowsConfirm(true);
  };

  const handleConfirmCreateModel = async (addToAll: boolean) => {
    if (!pendingNewModel) return;
    setSaving(true);
    const result = await createModel(pendingNewModel.name, pendingNewModel.model_id, pendingNewModel.cost, addToAll, pendingNewModel.kie_cost_usd);
    setSaving(false);
    setShowAddToWorkflowsConfirm(false);
    if (result.success) {
      showToast(`Model "${pendingNewModel.name}" created successfully`, 'success');
      setNewModelName('');
      setNewModelId('');
      setNewModelCost('');
      setNewModelKieCost('');
    } else {
      showToast(result.error ?? 'Failed to create model', 'error');
    }
    setPendingNewModel(null);
  };

  const handleCancelCreateModel = () => {
    setShowAddToWorkflowsConfirm(false);
    setPendingNewModel(null);
    setNewModelName('');
    setNewModelId('');
    setNewModelCost('');
    setNewModelKieCost('');
  };

  // Credit Tier handlers
  const handleCreateTier = async () => {
    if (!newTierName.trim()) { showToast('Tier name is required', 'error'); return; }
    const uzsPrice = parseFloat(newTierUzsPrice);
    const credits = parseInt(newTierCredits);
    if (isNaN(uzsPrice) || uzsPrice <= 0) { showToast('Please enter a valid UZS price', 'error'); return; }
    if (isNaN(credits) || credits <= 0) { showToast('Please enter a valid credit amount', 'error'); return; }
    setSaving(true);
    const result = editingTier
      ? await updateTier(editingTier.id, { name: newTierName.trim(), uzs_price: uzsPrice, credit_amount: credits })
      : await createTier(newTierName.trim(), uzsPrice, credits);
    setSaving(false);
    if (result.success) {
      showToast(editingTier ? 'Tier updated' : 'Tier created', 'success');
      setShowCreateTierModal(false);
      setEditingTier(null);
      setNewTierName(''); setNewTierUzsPrice(''); setNewTierCredits('');
    } else {
      showToast(result.error ?? 'Failed to save tier', 'error');
    }
  };

  const handleEditTier = (tier: CreditTier) => {
    setEditingTier(tier);
    setNewTierName(tier.name);
    setNewTierUzsPrice(String(tier.uzs_price));
    setNewTierCredits(String(tier.credit_amount));
    setShowCreateTierModal(true);
  };

  const handleCloseTierModal = () => {
    setShowCreateTierModal(false);
    setEditingTier(null);
    setNewTierName(''); setNewTierUzsPrice(''); setNewTierCredits('');
  };

  const handleToggleTierActive = async (tier: CreditTier) => {
    setSaving(true);
    const result = await toggleTierActive(tier.id, !tier.is_active);
    setSaving(false);
    if (result.success) {
      showToast(`Tier "${tier.name}" ${!tier.is_active ? 'activated' : 'deactivated'}`, 'success');
    } else {
      showToast(result.error ?? 'Failed to toggle tier', 'error');
    }
  };

  // API Pricing handlers
  const handleCreatePricing = async () => {
    if (!newPricingModel.trim()) { showToast('Model name is required', 'error'); return; }
    if (!newPricingDate) { showToast('Effective date is required', 'error'); return; }
    const inputP = parseFloat(newPricingInput);
    const outputP = parseFloat(newPricingOutput);
    const cachedP = parseFloat(newPricingCached);
    if (isNaN(inputP) || isNaN(outputP) || isNaN(cachedP)) { showToast('Please enter valid prices', 'error'); return; }
    setSaving(true);
    const result = await addPricing(newPricingModel.trim(), inputP, outputP, cachedP, newPricingDate);
    setSaving(false);
    if (result.success) {
      showToast('API pricing added', 'success');
      setShowCreatePricingModal(false);
      setNewPricingModel(''); setNewPricingInput(''); setNewPricingOutput(''); setNewPricingCached(''); setNewPricingDate('');
    } else {
      showToast(result.error ?? 'Failed to add pricing', 'error');
    }
  };

  // Workflow Type Pricing Defaults handlers
  const handleOpenTypeDefaults = (type: WorkflowType) => {
    setEditingTypeDefaults(type);
    setEditTypePurchasePrice(String(type.default_purchase_price ?? 0));
    // Populate per-model costs: use type defaults, fallback to global model cost
    const costs: Record<string, string> = {};
    for (const model of models) {
      const typeDefault = type.ai_model_defaults.find(d => d.ai_model_id === model.id);
      costs[model.id] = String(typeDefault?.default_generation_cost ?? model.generation_cost ?? 0);
    }
    setEditTypeModelCosts(costs);
  };

  const handleSaveTypeDefaults = async () => {
    if (!editingTypeDefaults) return;
    const purchasePrice = parseFloat(editTypePurchasePrice);
    if (isNaN(purchasePrice) || purchasePrice < 0) {
      showToast('Please enter a valid purchase price', 'error');
      return;
    }
    const modelDefaults: AIModelDefault[] = models.map(m => ({
      ai_model_id: m.id,
      default_generation_cost: parseFloat(editTypeModelCosts[m.id] || '0') || 0,
    }));
    setSaving(true);
    const result = await updatePricingDefaults(editingTypeDefaults.id, purchasePrice, modelDefaults);
    setSaving(false);
    if (result.success) {
      showToast(`Pricing defaults for "${editingTypeDefaults.names.en}" updated`, 'success');
      setEditingTypeDefaults(null);
    } else {
      showToast(result.error ?? 'Failed to update pricing defaults', 'error');
    }
  };

  const handleCloseTypeDefaults = () => {
    setEditingTypeDefaults(null);
    setEditTypePurchasePrice('');
    setEditTypeModelCosts({});
  };

  // Bulk Update Generation Costs by Type handlers
  const handleOpenBulkUpdateByType = () => {
    setShowBulkUpdateByTypeModal(true);
    setBulkSelectedTypeId('');
    setBulkModelPrices(Object.fromEntries(models.map(m => [m.id, String(m.generation_cost ?? 0)])));
  };

  const handleCloseBulkUpdateByType = () => {
    setShowBulkUpdateByTypeModal(false);
    setBulkSelectedTypeId('');
    setBulkModelPrices({});
  };

  const handleSubmitBulkUpdateByType = async () => {
    if (!bulkSelectedTypeId) {
      showToast('Please select a workflow type', 'error');
      return;
    }
    const modelPrices = models.map(m => ({
      ai_model_id: m.id,
      cost: parseFloat(bulkModelPrices[m.id] || '0') || 0,
    }));
    setBulkUpdating(true);
    const result = await bulkUpdateGenerationCostsByType(bulkSelectedTypeId, modelPrices);
    setBulkUpdating(false);
    if (result.success) {
      const typeName = workflowTypes.find(t => t.id === bulkSelectedTypeId)?.names.en ?? 'Unknown';
      showToast(`Updated generation costs for all "${typeName}" workflows`, 'success');
      handleCloseBulkUpdateByType();
    } else {
      showToast(result.error ?? 'Failed to bulk update generation costs', 'error');
    }
  };

  const bulkTypeWorkflowCount = bulkSelectedTypeId
    ? workflowTypes.find(t => t.id === bulkSelectedTypeId)?.workflow_count ?? 0
    : 0;

  const handleConfirmDeleteModel = async () => {
    if (!deletingModel) return;
    setSaving(true);
    setDeleteError(null);
    const result = await deleteModel(deletingModel.id);
    setSaving(false);
    if (result.success) {
      showToast(`Model "${deletingModel.name}" deleted`, 'success');
      setDeletingModel(null);
    } else {
      setDeleteError(result.error ?? 'Failed to delete model');
    }
  };

  const filteredConfigs = configs.filter((c) =>
    c.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
  );

  const filteredModels = models.filter((m) =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.model_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Settings className="w-8 h-8 text-indigo-500" />
              Configs
            </h1>
            <p className="text-white/40 mt-1">Manage application configuration values</p>
          </div>
          {canManage && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Config
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
          <input
            type="text"
            placeholder="Search configs and models..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
          />
        </div>

        {/* Configs Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading configs...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading configs: {error}</p>
            </div>
          ) : filteredConfigs.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No configs found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Key</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Value</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {filteredConfigs.map((config) => (
                      <motion.tr
                        key={config.key}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <span className="font-mono text-sm text-indigo-400">{config.key}</span>
                            {config.description && (
                              <p className="text-xs text-white/30 mt-1">{config.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-white/80 font-mono break-all">{config.value}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {canManage && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleEdit(config)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingKey(config.key)}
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

        {/* AI Models Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Cpu className="w-6 h-6 text-indigo-500" />
              AI Models & Default Prices
            </h2>
            {canManage && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenBulkUpdateByType}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white/60 hover:text-white rounded-xl font-bold transition-all"
                >
                  <DollarSign className="w-4 h-4" />
                  Bulk Update by Type
                </button>
                <button
                  onClick={() => setShowCreateModelModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Add AI Model
                </button>
              </div>
            )}
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {modelsLoading ? (
              <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p>Loading AI models...</p>
              </div>
            ) : modelsError ? (
              <div className="p-20 text-center text-red-400">
                <p>Error loading models: {modelsError}</p>
              </div>
            ) : filteredModels.length === 0 ? (
              <div className="p-20 text-center text-white/20">
                <p>No AI models found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Model Name</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Model ID</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Default Price</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">KIE Cost (USD)</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {filteredModels.map((model) => (
                        <motion.tr
                          key={model.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/5 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <span className="text-sm text-white font-medium">{model.name}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-white/60 font-mono">{model.model_id}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 text-sm text-emerald-400 font-mono">
                              <DollarSign className="w-3.5 h-3.5" />
                              {model.generation_cost ?? '—'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 text-sm text-purple-400 font-mono">
                              <DollarSign className="w-3.5 h-3.5" />
                              {model.kie_cost_usd ?? '0'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {canManage && (
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleEditModel(model)}
                                  className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                  title="Edit price"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => { setDeletingModel(model); setDeleteError(null); }}
                                  className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                                  title="Delete model"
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

        {/* Workflow Type Pricing Defaults Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-indigo-500" />
              Workflow Type Pricing Defaults
            </h2>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {workflowTypes.length === 0 ? (
              <div className="p-20 text-center text-white/20">
                <p>No workflow types found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Purchase Price</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Per-Model Costs</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {workflowTypes.map((wt) => (
                        <motion.tr
                          key={wt.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/5 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <div>
                              <span className="text-sm text-white font-medium">{wt.names.en}</span>
                              <span className="ml-2 text-xs font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                                {wt.slug}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 text-sm text-emerald-400 font-mono">
                              <DollarSign className="w-3.5 h-3.5" />
                              {wt.default_purchase_price}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {wt.ai_model_defaults.length > 0 ? (
                                wt.ai_model_defaults.map((d) => {
                                  const model = models.find(m => m.id === d.ai_model_id);
                                  return (
                                    <span key={d.ai_model_id} className="text-xs bg-white/5 border border-white/10 rounded px-2 py-0.5 text-white/60">
                                      {model?.name ?? 'Unknown'}: <span className="text-emerald-400 font-mono">{d.default_generation_cost}</span>
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-xs text-white/20">Using global defaults</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {canManage && (
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleOpenTypeDefaults(wt)}
                                  className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                  title="Edit pricing defaults"
                                >
                                  <Edit2 className="w-4 h-4" />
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

        {/* Credit Tiers Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Layers className="w-6 h-6 text-indigo-500" />
              Credit Tiers
            </h2>
            {canManage && (
              <button
                onClick={() => setShowCreateTierModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Tier
              </button>
            )}
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {tiersLoading ? (
              <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p>Loading credit tiers...</p>
              </div>
            ) : tiersError ? (
              <div className="p-20 text-center text-red-400">
                <p>Error loading tiers: {tiersError}</p>
              </div>
            ) : tiers.length === 0 ? (
              <div className="p-20 text-center text-white/20">
                <p>No credit tiers found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">UZS Price</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Credits</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">USD</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {tiers.map((tier) => (
                        <motion.tr
                          key={tier.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/5 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <span className="text-sm text-white font-medium">{tier.name}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-white/80 font-mono">{Number(tier.uzs_price).toLocaleString()}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-indigo-400 font-mono">{tier.credit_amount}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-emerald-400 font-mono">
                              {currentRate ? `$${(tier.uzs_price / currentRate.uzs_per_usd).toFixed(2)}` : '—'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              tier.is_active
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : 'bg-red-500/10 border border-red-500/20 text-red-400'
                            }`}>
                              {tier.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {canManage && (
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleEditTier(tier)}
                                  className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                  title="Edit tier"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleTierActive(tier)}
                                  className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${
                                    tier.is_active ? 'text-white/60 hover:text-red-400' : 'text-white/60 hover:text-emerald-400'
                                  }`}
                                  title={tier.is_active ? 'Deactivate' : 'Activate'}
                                >
                                  <Power className="w-4 h-4" />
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

        {/* API Pricing Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Calendar className="w-6 h-6 text-indigo-500" />
              API Pricing
            </h2>
            {canManage && (
              <button
                onClick={() => setShowCreatePricingModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Pricing
              </button>
            )}
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {pricingLoading ? (
              <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p>Loading API pricing...</p>
              </div>
            ) : pricingError ? (
              <div className="p-20 text-center text-red-400">
                <p>Error loading pricing: {pricingError}</p>
              </div>
            ) : pricing.length === 0 ? (
              <div className="p-20 text-center text-white/20">
                <p>No API pricing found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Model</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Input/1M</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Output/1M</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Cached/1M</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Effective Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {pricing.map((row) => (
                        <motion.tr
                          key={row.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/5 transition-colors"
                        >
                          <td className="px-6 py-4">
                            <span className="text-sm text-white font-medium">{row.model_name}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-emerald-400 font-mono">${row.input_price_per_1m}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-emerald-400 font-mono">${row.output_price_per_1m}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-emerald-400 font-mono">${row.cached_input_price_per_1m}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-white/60">{row.effective_date}</span>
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
      </div>

      {/* Edit Config Modal */}
      <AnimatePresence>
        {editingConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleClose}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Edit Config</h2>
                <button
                  onClick={handleClose}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Key</label>
                  <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white/60 font-mono text-sm">
                    {editingConfig.key}
                  </div>
                  {editingConfig.description && (
                    <p className="text-xs text-white/30 mt-2">{editingConfig.description}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Value</label>
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Model Cost Modal */}
      <AnimatePresence>
        {editingModel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleCloseModel}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Edit Model Price</h2>
                <button
                  onClick={handleCloseModel}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Model</label>
                  <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white/60 text-sm">
                    {editingModel.name}
                    <span className="ml-2 text-white/30 font-mono">({editingModel.model_id})</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
                    Generation Cost
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editCost}
                    onChange={(e) => setEditCost(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
                    KIE Cost (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.000001"
                    value={editKieCost}
                    onChange={(e) => setEditKieCost(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleCloseModel}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveModel}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Config Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Add Config</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Key</label>
                  <input
                    type="text"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="config_key_name"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Value</label>
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Description (optional)</label>
                  <input
                    type="text"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    placeholder="What this config does..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={saving || !newKey.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Create
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingKey && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setDeletingKey(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Delete Config</h2>
                <p className="text-white/60 text-sm">
                  Are you sure you want to delete <span className="font-mono text-red-400">{deletingKey}</span>? This action cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setDeletingKey(null)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deletingKey)}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Model Modal */}
      <AnimatePresence>
        {showCreateModelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateModelModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Add AI Model</h2>
                <button
                  onClick={() => setShowCreateModelModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Model Name</label>
                  <input
                    type="text"
                    value={newModelName}
                    onChange={(e) => setNewModelName(e.target.value)}
                    placeholder="GPT-4o"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Model ID</label>
                  <input
                    type="text"
                    value={newModelId}
                    onChange={(e) => setNewModelId(e.target.value)}
                    placeholder="gpt-4o"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Default Generation Cost</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newModelCost}
                    onChange={(e) => setNewModelCost(e.target.value)}
                    placeholder="0"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">KIE Cost (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.000001"
                    value={newModelKieCost}
                    onChange={(e) => setNewModelKieCost(e.target.value)}
                    placeholder="0.02"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setShowCreateModelModal(false)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitCreateModel}
                  disabled={!newModelName.trim() || !newModelId.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                  Continue
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add to All Workflows? Confirmation */}
      <AnimatePresence>
        {showAddToWorkflowsConfirm && pendingNewModel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleCancelCreateModel}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Add to All Workflows?</h2>
                <p className="text-white/60 text-sm">
                  Do you want to add <span className="font-medium text-white">{pendingNewModel.name}</span> to all existing workflows with a default price of <span className="font-mono text-emerald-400">${pendingNewModel.cost}</span>?
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleCancelCreateModel}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleConfirmCreateModel(false)}
                  disabled={saving}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl font-medium transition-all disabled:opacity-50"
                >
                  No, Just Create
                </button>
                <button
                  onClick={() => handleConfirmCreateModel(true)}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Yes, Add to All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Model Confirmation */}
      <AnimatePresence>
        {deletingModel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setDeletingModel(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Delete AI Model</h2>
                <p className="text-white/60 text-sm">
                  Are you sure you want to delete <span className="font-medium text-white">{deletingModel.name}</span>? It will be removed from all workflows.
                </p>
                {deleteError && (
                  <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                    {deleteError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setDeletingModel(null)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDeleteModel}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Update All Workflows? Confirmation */}
      <AnimatePresence>
        {showUpdateWorkflowsConfirm && pendingCostUpdate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => { setShowUpdateWorkflowsConfirm(false); setPendingCostUpdate(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Update All Workflows?</h2>
                <p className="text-white/60 text-sm">
                  Do you also want to update the price for <span className="font-medium text-white">{pendingCostUpdate.name}</span> in all existing workflows?
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => { setShowUpdateWorkflowsConfirm(false); setPendingCostUpdate(null); }}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleConfirmCostUpdate(false)}
                  disabled={saving}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl font-medium transition-all disabled:opacity-50"
                >
                  No, Default Only
                </button>
                <button
                  onClick={() => handleConfirmCostUpdate(true)}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Yes, Update All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create/Edit Tier Modal */}
      <AnimatePresence>
        {showCreateTierModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleCloseTierModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">{editingTier ? 'Edit Tier' : 'Add Tier'}</h2>
                <button
                  onClick={handleCloseTierModal}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Name</label>
                  <input
                    type="text"
                    value={newTierName}
                    onChange={(e) => setNewTierName(e.target.value)}
                    placeholder="Testing"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">UZS Price</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={newTierUzsPrice}
                    onChange={(e) => setNewTierUzsPrice(e.target.value)}
                    placeholder="99000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Credit Amount</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={newTierCredits}
                    onChange={(e) => setNewTierCredits(e.target.value)}
                    placeholder="50"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleCloseTierModal}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTier}
                  disabled={saving || !newTierName.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {editingTier ? 'Save' : 'Create'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add API Pricing Modal */}
      <AnimatePresence>
        {showCreatePricingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreatePricingModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Add API Pricing</h2>
                <button
                  onClick={() => setShowCreatePricingModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Model Name</label>
                  <input
                    type="text"
                    value={newPricingModel}
                    onChange={(e) => setNewPricingModel(e.target.value)}
                    placeholder="gpt-5-mini-2025-08-07"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Input Price per 1M tokens</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newPricingInput}
                    onChange={(e) => setNewPricingInput(e.target.value)}
                    placeholder="0.15"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Output Price per 1M tokens</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newPricingOutput}
                    onChange={(e) => setNewPricingOutput(e.target.value)}
                    placeholder="0.60"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Cached Input Price per 1M tokens</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newPricingCached}
                    onChange={(e) => setNewPricingCached(e.target.value)}
                    placeholder="0.075"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Effective Date</label>
                  <input
                    type="date"
                    value={newPricingDate}
                    onChange={(e) => setNewPricingDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setShowCreatePricingModal(false)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePricing}
                  disabled={saving || !newPricingModel.trim() || !newPricingDate}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Create
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Update Generation Costs by Type Modal */}
      <AnimatePresence>
        {showBulkUpdateByTypeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleCloseBulkUpdateByType}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Bulk Update Generation Costs by Type</h2>
                <button
                  onClick={handleCloseBulkUpdateByType}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Workflow Type</label>
                  <select
                    value={bulkSelectedTypeId}
                    onChange={(e) => setBulkSelectedTypeId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all appearance-none"
                  >
                    <option value="" className="bg-neutral-900 text-white/40">Select type...</option>
                    {workflowTypes.map(t => (
                      <option key={t.id} value={t.id} className="bg-neutral-900">
                        {t.names.en} ({t.slug}) - {t.workflow_count} workflows
                      </option>
                    ))}
                  </select>
                </div>

                {bulkSelectedTypeId && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
                    <p className="text-sm text-amber-400">
                      This will update generation costs on <span className="font-bold">{bulkTypeWorkflowCount}</span> workflow{bulkTypeWorkflowCount !== 1 ? 's' : ''}. This action cannot be undone.
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-3">
                    Per-Model Generation Costs
                  </label>
                  <div className="space-y-3">
                    {models.map((model) => (
                      <div key={model.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
                        <div>
                          <div className="text-sm text-white font-medium">{model.name}</div>
                          <div className="text-[10px] text-white/30 font-mono">{model.model_id}</div>
                        </div>
                        <div className="relative w-24">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/20">$</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={bulkModelPrices[model.id] || '0'}
                            onChange={(e) => setBulkModelPrices(prev => ({ ...prev, [model.id]: e.target.value }))}
                            className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 pl-5 pr-2 text-xs text-white focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleCloseBulkUpdateByType}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitBulkUpdateByType}
                  disabled={bulkUpdating || !bulkSelectedTypeId}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkUpdating ? (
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

      {/* Edit Workflow Type Pricing Defaults Modal */}
      <AnimatePresence>
        {editingTypeDefaults && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleCloseTypeDefaults}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">
                  Pricing Defaults: {editingTypeDefaults.names.en}
                </h2>
                <button
                  onClick={handleCloseTypeDefaults}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
                    Default Purchase Price (credits)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editTypePurchasePrice}
                    onChange={(e) => setEditTypePurchasePrice(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-3">
                    Per-Model Generation Costs
                  </label>
                  <div className="space-y-3">
                    {models.map((model) => (
                      <div key={model.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
                        <div>
                          <div className="text-sm text-white font-medium">{model.name}</div>
                          <div className="text-[10px] text-white/30 font-mono">{model.model_id}</div>
                        </div>
                        <div className="relative w-24">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/20">$</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editTypeModelCosts[model.id] || '0'}
                            onChange={(e) => setEditTypeModelCosts(prev => ({ ...prev, [model.id]: e.target.value }))}
                            className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 pl-5 pr-2 text-xs text-white focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={handleCloseTypeDefaults}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTypeDefaults}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-6 right-6 z-50 px-6 py-3 rounded-xl font-medium shadow-lg ${
              toast.type === 'success'
                ? 'bg-emerald-500/90 text-white'
                : 'bg-red-500/90 text-white'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default ConfigsPage;
