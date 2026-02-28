import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Loader2,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAIModels } from '../hooks/useAIModels';
import { useCategories } from '../hooks/useCategories';
import { useSubcategories } from '../hooks/useSubcategories';
import { CreateBatchData, useWorkflowBatches } from '../hooks/useWorkflowBatches';
import { useWorkflowTypes } from '../hooks/useWorkflowTypes';
import { useToast } from './ToastProvider';
import WorkflowTypeSelector from './WorkflowTypeSelector';

const VALID_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

const WorkflowBatchForm: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { categories } = useCategories();
  const { subcategories } = useSubcategories();
  const { createBatch } = useWorkflowBatches();
  const { models: aiModels } = useAIModels();
  const { types: workflowTypes, loading: typesLoading } = useWorkflowTypes();

  // Workflow type
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);

  // Basic info
  const [nameEn, setNameEn] = useState('');
  const [nameUz, setNameUz] = useState('');
  const [price, setPrice] = useState('2');

  // AI model selection
  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  const [modelCosts, setModelCosts] = useState<Record<string, string>>({});

  // Reference image
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Subcategory selection
  const [selectedSubcategories, setSelectedSubcategories] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Generate preview URL for reference image
  useEffect(() => {
    if (!referenceFile) {
      setReferencePreview(null);
      return;
    }
    const url = URL.createObjectURL(referenceFile);
    setReferencePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [referenceFile]);

  // Auto-select all models when they load
  useEffect(() => {
    if (aiModels.length > 0 && selectedModels.size === 0) {
      setSelectedModels(new Set(aiModels.map(m => m.id)));
      setModelCosts(Object.fromEntries(aiModels.map(m => [m.id, (m.generation_cost || 5).toString()])));
    }
  }, [aiModels]);

  // Auto-populate pricing from workflow type defaults when type changes
  useEffect(() => {
    if (!selectedTypeId || workflowTypes.length === 0 || aiModels.length === 0) return;
    const selectedType = workflowTypes.find(t => t.id === selectedTypeId);
    if (!selectedType) return;

    // Set purchase price from type default
    if (selectedType.default_purchase_price > 0) {
      setPrice(String(selectedType.default_purchase_price));
    }

    // Set per-model costs from type defaults, fallback to global
    const costs: Record<string, string> = {};
    for (const model of aiModels) {
      const typeDefault = selectedType.ai_model_defaults.find(d => d.ai_model_id === model.id);
      costs[model.id] = String(typeDefault?.default_generation_cost ?? model.generation_cost ?? 5);
    }
    setModelCosts(costs);
  }, [selectedTypeId, workflowTypes, aiModels]);

  // Group subcategories by category
  const categoriesWithSubs = categories.map(cat => ({
    ...cat,
    subs: subcategories.filter(s => s.category_id === cat.id),
  }));

  const handleFileSelect = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!VALID_IMAGE_TYPES.includes(file.type)) {
      toastError('Invalid file type. Use JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toastError('File too large. Max 10MB.');
      return;
    }
    setReferenceFile(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFileSelect(files);
  }, []);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  };

  const toggleSubcategory = (subcategoryId: string) => {
    setSelectedSubcategories(prev => {
      const next = new Set(prev);
      if (next.has(subcategoryId)) next.delete(subcategoryId);
      else next.add(subcategoryId);
      return next;
    });
  };

  const selectAllInCategory = (categoryId: string) => {
    const subs = subcategories.filter(s => s.category_id === categoryId && (s.image_count ?? 0) > 0);
    setSelectedSubcategories(prev => {
      const next = new Set(prev);
      const allSelected = subs.every(s => next.has(s.id));
      if (allSelected) {
        subs.forEach(s => next.delete(s.id));
      } else {
        subs.forEach(s => next.add(s.id));
      }
      return next;
    });
  };

  const canSubmit = selectedTypeId && nameEn.trim() && nameUz.trim() && price && referenceFile && selectedSubcategories.size > 0 && selectedModels.size > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Build AI model tier configs from selection
      const aiModelConfigs = Array.from(selectedModels).map(id => ({
        id,
        cost: parseFloat(modelCosts[id] || '5'),
      }));

      const subcategoryData = Array.from(selectedSubcategories).map(subId => {
        const sub = subcategories.find(s => s.id === subId);
        return { id: subId, category_id: sub?.category_id || '' };
      });

      const data: CreateBatchData = {
        name_en: nameEn.trim(),
        name_uz: nameUz.trim(),
        price: parseFloat(price),
        referenceFile: referenceFile!,
        subcategoryIds: subcategoryData,
        model_configs: { ai_models: aiModelConfigs },
        workflow_type_id: selectedTypeId!,
      };

      await createBatch(data);
      success('Batch created! Generation started.');
      navigate('/workflows/review');
    } catch (err: any) {
      console.error('Failed to create batch:', err);
      toastError(err.message || 'Failed to create batch');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-white/40 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Workflows</span>
        </button>
        <button
          type="submit"
          disabled={!canSubmit || isSubmitting}
          className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95 disabled:active:scale-100 flex items-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          <span>Create Batch & Generate</span>
        </button>
      </div>

      {/* Section 1: Basic Info */}
      <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
          <Info className="w-5 h-5 text-indigo-500" />
          Basic Information
        </h2>

        <div className="space-y-4">
          <WorkflowTypeSelector
            types={workflowTypes}
            selectedTypeId={selectedTypeId}
            onSelect={setSelectedTypeId}
            loading={typesLoading}
          />

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60">Workflow Name (English)</label>
            <input
              type="text"
              required
              value={nameEn}
              placeholder="e.g. Urban Style T-Shirt"
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60">Workflow Name (Uzbek)</label>
            <input
              type="text"
              required
              value={nameUz}
              placeholder="Masalan: Shahar uslubidagi futbolka"
              onChange={(e) => setNameUz(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60">Price</label>
            <div className="relative group/price">
              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within/price:text-indigo-500 transition-colors" />
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Reference Image */}
      <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
          <ImageIcon className="w-5 h-5 text-indigo-500" />
          Reference Image
        </h2>

        {referencePreview ? (
          <div className="relative group">
            <img
              src={referencePreview}
              alt="Reference preview"
              className="w-full max-h-64 object-contain rounded-xl border border-white/10"
            />
            <button
              type="button"
              onClick={() => setReferenceFile(null)}
              className="absolute top-2 right-2 px-3 py-1.5 bg-black/60 border border-white/10 rounded-lg text-white/60 hover:text-white text-xs font-medium transition-colors"
            >
              Change
            </button>
          </div>
        ) : (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-white/10 hover:border-white/20 bg-white/[0.02]'
            }`}
          >
            {isDragging ? (
              <Upload className="w-10 h-10 text-indigo-400" />
            ) : (
              <ImagePlus className="w-10 h-10 text-white/20" />
            )}
            <p className="text-sm text-white/40">
              {isDragging ? 'Drop image here' : 'Drop reference image here or click to browse'}
            </p>
            <p className="text-xs text-white/20">
              JPEG, PNG, or WebP — max 10MB
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            handleFileSelect(files);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
        />
      </section>

      {/* Section 3: Subcategory Selection */}
      <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ChevronDown className="w-5 h-5 text-indigo-500" />
            Subcategory Selection
          </h2>
          <span className={`text-sm font-medium ${selectedSubcategories.size > 0 ? 'text-indigo-400' : 'text-white/30'}`}>
            {selectedSubcategories.size} selected
          </span>
        </div>

        <div className="space-y-3">
          {categoriesWithSubs.map(cat => {
            const isExpanded = expandedCategories.has(cat.id);
            const subsWithImages = cat.subs.filter(s => (s.image_count ?? 0) > 0);
            const allSelected = subsWithImages.length > 0 && subsWithImages.every(s => selectedSubcategories.has(s.id));
            const someSelected = subsWithImages.some(s => selectedSubcategories.has(s.id));

            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-white/10 rounded-xl overflow-hidden"
              >
                {/* Category header */}
                <div
                  className="flex items-center justify-between px-4 py-3 bg-white/5 cursor-pointer hover:bg-white/[0.08] transition-colors"
                  onClick={() => toggleCategory(cat.id)}
                >
                  <div className="flex items-center gap-3">
                    <ChevronRight
                      className={`w-4 h-4 text-white/40 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                    />
                    <span className="text-white font-medium">{cat.names.en}</span>
                    <span className="text-xs text-white/30">({cat.subs.length} subcategories)</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectAllInCategory(cat.id);
                    }}
                    className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                      allSelected
                        ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                        : someSelected
                          ? 'bg-white/5 border-white/10 text-white/60'
                          : 'bg-white/5 border-white/10 text-white/40 hover:text-white/60'
                    }`}
                  >
                    {allSelected ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                {/* Subcategory chips */}
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-4 py-3 flex flex-wrap gap-2"
                  >
                    {cat.subs.map(sub => {
                      const hasImages = (sub.image_count ?? 0) > 0;
                      const isSelected = selectedSubcategories.has(sub.id);

                      return (
                        <button
                          key={sub.id}
                          type="button"
                          disabled={!hasImages}
                          onClick={() => toggleSubcategory(sub.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                            !hasImages
                              ? 'opacity-30 cursor-not-allowed border-red-500/20 text-red-400/60'
                              : isSelected
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                                : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/20'
                          }`}
                          title={!hasImages ? 'No images available' : undefined}
                        >
                          <span className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${hasImages ? 'bg-emerald-400' : 'bg-red-400'}`} />
                            {sub.names.en}
                          </span>
                        </button>
                      );
                    })}
                    {cat.subs.length === 0 && (
                      <p className="text-xs text-white/20 py-2">No subcategories</p>
                    )}
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Section 4: AI Model Tiers & Generation Costs */}
      <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
          <DollarSign className="w-5 h-5 text-indigo-500" />
          AI Model Tiers & Generation Costs
        </h2>
        <div className="space-y-4">
          {aiModels.map((model) => {
            const isSelected = selectedModels.has(model.id);
            return (
              <div
                key={model.id}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? 'bg-indigo-500/5 border-indigo-500/20'
                    : 'bg-white/5 border-white/10 opacity-60 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Set(selectedModels);
                      if (next.has(model.id)) next.delete(model.id);
                      else next.add(model.id);
                      setSelectedModels(next);
                    }}
                    className={`w-10 h-6 rounded-full relative transition-all duration-300 ${
                      isSelected ? 'bg-indigo-500' : 'bg-white/10'
                    }`}
                  >
                    <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
                      isSelected ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                  <div>
                    <div className="font-bold text-white text-sm">{model.name}</div>
                    <div className="text-[10px] text-white/30 uppercase tracking-widest">{model.model_id}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium text-white/20 uppercase">Cost</span>
                  <div className="relative w-24">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/20">$</span>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!isSelected}
                      value={modelCosts[model.id] || '0'}
                      onChange={(e) => setModelCosts(prev => ({ ...prev, [model.id]: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 pl-5 pr-2 text-xs text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-20 transition-all font-mono"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-white/30">
          Select which AI model tiers to enable and set per-generation costs for each.
        </p>
      </section>
    </form>
  );
};

export default WorkflowBatchForm;
