import { ArrowLeft, Boxes, Check, ChevronDown, DollarSign, Image as ImageIcon, Info, Loader2 } from 'lucide-react';
import React, { useState } from 'react';
import { AIModel } from '../hooks/useAIModels';
import { Workflow } from '../hooks/useWorkflows';
import { useWorkflowTypes } from '../hooks/useWorkflowTypes';
import { useToast } from './ToastProvider';
import StepPipelinePreview from './StepPipelinePreview';

interface WorkflowFormProps {
  initialData?: Workflow;
  onSubmit: (data: Partial<Workflow>, modelConfigs: { id: string; cost: number }[]) => Promise<void>;
  aiModels: AIModel[];
  categories: { id: string; names: { en: string; uz: string } }[];
  subcategories: { id: string; names: { en: string; uz: string }; category_id: string }[];
  onBack: () => void;
}

const WorkflowForm: React.FC<WorkflowFormProps> = ({ 
  initialData, 
  onSubmit, 
  aiModels, 
  categories,
  subcategories,
  onBack 
}) => {
  const { success, error: toastError } = useToast();
  const { types: workflowTypes } = useWorkflowTypes();
  const workflowType = workflowTypes.find(t => t.id === initialData?.workflow_type_id);

  // State for internationalized names
  const [names, setNames] = useState({
    en: initialData?.names?.en || '',
    uz: initialData?.names?.uz || ''
  });
  // Legacy name field sync (optional, for safety)
  // const [name, setName] = useState(initialData?.name || ''); 
  
  const [categoryId, setCategoryId] = useState(initialData?.category_id || '');
  const [subcategoryId, setSubcategoryId] = useState(initialData?.subcategory_id || '');
  const [price, setPrice] = useState(initialData?.price?.toString() || '2');
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const [isPublic, setIsPublic] = useState(initialData?.is_public ?? false);
  const [beforeUrl, setBeforeUrl] = useState(initialData?.before_image_url || '');
  const [afterUrl, setAfterUrl] = useState(initialData?.after_image_url || '');
  const [referenceUrl, setReferenceUrl] = useState(initialData?.reference_image_url || '');
  
  // Model selection and cost management
  const [selectedModels, setSelectedModels] = useState<Set<string>>(
    new Set(initialData?.enabled_models?.map(m => m.id) || aiModels.map(m => m.id))
  );
  const [modelCosts, setModelCosts] = useState<Record<string, string>>(
    initialData?.enabled_models?.reduce((acc, m) => ({ ...acc, [m.id]: m.cost.toString() }), {}) ||
    Object.fromEntries(aiModels.map(m => [m.id, (m.generation_cost || 5).toString()]))
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageErrors, setImageErrors] = useState({ before: false, after: false, reference: false });

  // Auto-activate models for new workflows once they load
  React.useEffect(() => {
    if (!initialData && aiModels.length > 0 && selectedModels.size === 0) {
      setSelectedModels(new Set(aiModels.map(m => m.id)));
    }
  }, [aiModels, initialData]);

  // Auto-populate pricing from workflow type defaults for new workflows
  React.useEffect(() => {
    if (initialData || !workflowType || aiModels.length === 0) return;

    // Set purchase price from type default
    if (workflowType.default_purchase_price > 0) {
      setPrice(String(workflowType.default_purchase_price));
    }

    // Set per-model costs from type defaults, fallback to global
    const costs: Record<string, string> = {};
    for (const model of aiModels) {
      const typeDefault = workflowType.ai_model_defaults.find(d => d.ai_model_id === model.id);
      costs[model.id] = String(typeDefault?.default_generation_cost ?? model.generation_cost ?? 5);
    }
    setModelCosts(costs);
  }, [workflowType, aiModels, initialData]);

  // Filter subcategories based on selected category
  const filteredSubcategories = subcategories.filter(s => s.category_id === categoryId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!names.en || !names.uz || !categoryId) {
      toastError('Please fill in required fields (Names and Category)');
      return;
    }

    setIsSubmitting(true);
    try {
      const modelConfigs = Array.from(selectedModels).map(id => ({
        id,
        cost: parseFloat(modelCosts[id] || '0')
      }));

      await onSubmit({
        names, // Pass full names object
        category_id: categoryId,
        subcategory_id: subcategoryId || null,
        price: parseFloat(price),
        is_active: isActive,
        is_public: isPublic,
        before_image_url: beforeUrl,
        after_image_url: afterUrl,
        reference_image_url: referenceUrl || null,
        is_coming_soon: false
      }, modelConfigs);
      
      success(initialData ? 'Workflow updated successfully' : 'Workflow created successfully');
      onBack();
    } catch (err: any) {
      console.error(err);
      toastError(err.message || 'Failed to save workflow');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageError = (type: 'before' | 'after' | 'reference') => {
    setImageErrors(prev => ({ ...prev, [type]: true }));
  };

  const VisualPreview = ({ url, label, type }: { url: string; label: string; type: 'before' | 'after' | 'reference' }) => (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-white/60">{label}</label>
      <div className="aspect-[4/3] rounded-2xl bg-white/5 border-2 border-dashed border-white/10 overflow-hidden group relative transition-all hover:border-rose-500/20">
        {(url && !imageErrors[type]) ? (
          <img 
            src={url} 
            alt={label} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
            onError={() => handleImageError(type)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/20 gap-3">
            <ImageIcon className="w-10 h-10 stroke-[1.5]" />
            <span className="text-xs font-medium uppercase tracking-widest text-white/10">No Image Preview</span>
          </div>
        )}
      </div>
      <input
        type="text"
        placeholder="https://placehold.co/600x400/png"
        value={url}
        onChange={(e) => {
          if (type === 'before') setBeforeUrl(e.target.value);
          else if (type === 'after') setAfterUrl(e.target.value);
          else setReferenceUrl(e.target.value);
          setImageErrors(prev => ({ ...prev, [type]: false }));
        }}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-rose-500/50 transition-all font-mono placeholder:text-white/10"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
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
          disabled={isSubmitting}
          className="px-8 py-3 bg-white text-black font-bold rounded-2xl hover:bg-neutral-200 transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          <span>{initialData ? 'Update Workflow' : 'Create Workflow'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Basic Info */}
        <div className="space-y-8">
          <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
              <Info className="w-5 h-5 text-rose-500" />
              Basic Information
            </h2>
            
            <div className="space-y-4">
              {/* Workflow Type (read-only) */}
              {workflowType && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60 flex items-center gap-2">
                    <Boxes className="w-4 h-4" />
                    Workflow Type
                  </label>
                  <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                    <span className="text-sm text-white font-medium">{workflowType.names.en}</span>
                    <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                      {workflowType.slug}
                    </span>
                  </div>
                  <div className="bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3">
                    <div className="text-[10px] uppercase tracking-wider text-white/30 mb-2">Pipeline</div>
                    <StepPipelinePreview steps={workflowType.step_templates} />
                  </div>
                </div>
              )}

              {/* EN Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/60">Workflow Name (English)</label>
                <input
                  type="text"
                  required
                  value={names.en}
                  placeholder="e.g. Urban Style T-Shirt"
                  onChange={(e) => setNames(prev => ({ ...prev, en: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500/50 transition-all"
                />
              </div>

              {/* UZ Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/60">Workflow Name (Uzbek)</label>
                <input
                  type="text"
                  required
                  value={names.uz}
                  placeholder="Masalan: Shahar uslubidagi futbolka"
                  onChange={(e) => setNames(prev => ({ ...prev, uz: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500/50 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Category</label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setSubcategoryId('');
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500/50 transition-all appearance-none"
                  >
                    <option value="" className="bg-neutral-900 text-white/40">Select Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id} className="bg-neutral-900">{c.names.en}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Subcategory</label>
                  <select
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500/50 transition-all appearance-none disabled:opacity-30"
                    disabled={!categoryId}
                  >
                    <option value="" className="bg-neutral-900">Optional</option>
                    {filteredSubcategories.map(s => (
                      <option key={s.id} value={s.id} className="bg-neutral-900">{s.names.en}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-white/60">Workflow Price</label>
                <div className="relative group/price">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within/price:text-rose-500 transition-colors" />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-rose-500/50 transition-all font-mono"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
              <DollarSign className="w-5 h-5 text-rose-500" />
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
                        ? 'bg-rose-500/5 border-rose-500/20' 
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
                          isSelected ? 'bg-rose-500' : 'bg-white/10'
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
                            className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 pl-5 pr-2 text-xs text-white focus:outline-none focus:border-rose-500/50 disabled:opacity-20 transition-all font-mono"
                          />
                       </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Visuals & Settings */}
        <div className="space-y-8">
          <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
              <ImageIcon className="w-5 h-5 text-rose-500" />
              Workflow Visuals
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <VisualPreview url={beforeUrl} label="Before Image URL" type="before" />
              <VisualPreview url={afterUrl} label="After Image URL (Result)" type="after" />
              <VisualPreview url={referenceUrl} label="Reference Image URL" type="reference" />
            </div>
          </section>

          <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
              <ChevronDown className="w-5 h-5 text-rose-500" />
              Visibility & Status
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl">
                <div>
                  <div className="font-bold text-white text-sm uppercase tracking-wide">Active Status</div>
                  <div className="text-xs text-white/30">Whether users can see and use this workflow</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`w-12 h-6 rounded-full relative transition-all duration-300 ${
                    isActive ? 'bg-rose-500' : 'bg-white/10'
                  }`}
                >
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
                    isActive ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl">
                <div>
                  <div className="font-bold text-white text-sm uppercase tracking-wide">Privacy (Public)</div>
                  <div className="text-xs text-white/30 text-rose-500/80">Only public workflows appear in Explore</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPublic(!isPublic)}
                  className={`w-12 h-6 rounded-full relative transition-all duration-300 ${
                    isPublic ? 'bg-rose-500' : 'bg-white/10'
                  }`}
                >
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
                    isPublic ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
};

export default WorkflowForm;
