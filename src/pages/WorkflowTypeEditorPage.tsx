import { motion } from 'framer-motion';
import { ArrowLeft, Boxes, Check, Loader2, Workflow } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import InputTemplateEditor, { InputTemplateData } from '../components/InputTemplateEditor';
import Layout from '../components/Layout';
import StepPipelinePreview from '../components/StepPipelinePreview';
import StepTemplateEditor, { StepTemplateData } from '../components/StepTemplateEditor';
import { useWorkflowTypes } from '../hooks/useWorkflowTypes';

const WorkflowTypeEditorPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { types, loading: typesLoading, createType, updateType } = useWorkflowTypes();
  const isEditing = !!id;

  // Basic info
  const [nameEn, setNameEn] = useState('');
  const [nameUz, setNameUz] = useState('');
  const [slug, setSlug] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descUz, setDescUz] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  // Templates
  const [stepTemplates, setStepTemplates] = useState<StepTemplateData[]>([]);
  const [inputTemplates, setInputTemplates] = useState<InputTemplateData[]>([]);

  // Form state
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load existing data when editing
  useEffect(() => {
    if (isEditing && types.length > 0 && !loaded) {
      const existing = types.find(t => t.id === id);
      if (existing) {
        setNameEn(existing.names.en);
        setNameUz(existing.names.uz);
        setSlug(existing.slug);
        setDescEn(existing.descriptions.en);
        setDescUz(existing.descriptions.uz);
        setIsActive(existing.is_active);
        setSortOrder(existing.sort_order);
        setStepTemplates(existing.step_templates.map(s => ({
          step_order: s.step_order,
          step_type: s.step_type,
          config: s.config,
        })));
        setInputTemplates(existing.input_templates.map(inp => ({
          input_type: inp.input_type,
          label: inp.label,
          param_key: inp.param_key,
          is_required: inp.is_required,
          sort_order: inp.sort_order,
          config: inp.config,
        })));
        setLoaded(true);
      }
    } else if (!isEditing) {
      setLoaded(true);
    }
  }, [isEditing, types, id, loaded]);

  // Auto-generate slug from English name (only for new types)
  useEffect(() => {
    if (!isEditing) {
      const generated = nameEn
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setSlug(generated);
    }
  }, [nameEn, isEditing]);

  const canSubmit = nameEn.trim() && slug.trim() && stepTemplates.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSaving) return;

    setIsSaving(true);
    setError(null);

    const data = {
      slug: slug.trim(),
      names: { en: nameEn.trim(), uz: nameUz.trim() },
      descriptions: { en: descEn.trim(), uz: descUz.trim() },
      is_active: isActive,
      sort_order: sortOrder,
      step_templates: stepTemplates,
      input_templates: inputTemplates,
    };

    const result = isEditing
      ? await updateType(id!, data)
      : await createType(data);

    if (result.success) {
      navigate('/workflow-types');
    } else {
      setError(result.error || 'Failed to save workflow type.');
      setIsSaving(false);
    }
  };

  if (typesLoading && isEditing && !loaded) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <motion.form
        onSubmit={handleSubmit}
        className="space-y-8"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/workflow-types')}
              className="flex items-center gap-2 text-white/40 hover:text-white transition-colors group"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              <span>Back to Workflow Types</span>
            </button>
          </div>
          <button
            type="submit"
            disabled={!canSubmit || isSaving}
            className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95 disabled:active:scale-100 flex items-center gap-2"
          >
            {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            <span>{isEditing ? 'Save Changes' : 'Create Type'}</span>
          </button>
        </div>

        {/* Error display */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN (2/3) */}
          <div className="lg:col-span-2 space-y-8">
            {/* Section 1: Basic Information */}
            <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-white/5 pb-4">
                <Boxes className="w-5 h-5 text-indigo-500" />
                Basic Information
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="e.g. Faceless"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Name (Uzbek)</label>
                  <input
                    type="text"
                    value={nameUz}
                    onChange={(e) => setNameUz(e.target.value)}
                    placeholder="Masalan: Yuz ko'rsatmasdan"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Slug *</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g. faceless"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                  <p className="text-[10px] text-white/20">Unique identifier, auto-generated from name. Lowercase with hyphens.</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/60">Sort Order</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-white/60">Description</label>
                <div className="grid grid-cols-2 gap-4">
                  <textarea
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    rows={3}
                    placeholder="Description (English)"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all resize-y"
                  />
                  <textarea
                    value={descUz}
                    onChange={(e) => setDescUz(e.target.value)}
                    rows={3}
                    placeholder="Tavsif (O'zbekcha)"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50 transition-all resize-y"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Step Pipeline */}
            <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
              <div className="border-b border-white/5 pb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Workflow className="w-5 h-5 text-indigo-500" />
                    Step Pipeline
                    {stepTemplates.length > 0 && (
                      <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/60 font-normal ml-2">
                        {stepTemplates.length}
                      </span>
                    )}
                  </h2>
                </div>
                <p className="text-sm text-white/30 mt-1">
                  Define the generation steps. Each step runs sequentially — GPT steps analyze inputs, Image Gen steps produce the final output.
                </p>
              </div>

              {/* Pipeline Preview */}
              {stepTemplates.length > 0 && (
                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4">
                  <div className="text-[10px] uppercase tracking-wider text-white/30 mb-2">Preview</div>
                  <StepPipelinePreview steps={stepTemplates} />
                </div>
              )}

              <StepTemplateEditor steps={stepTemplates} onChange={setStepTemplates} />
            </section>
          </div>

          {/* RIGHT COLUMN (1/3) */}
          <div className="space-y-8">
            {/* Section 3: User Inputs */}
            <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
              <div className="border-b border-white/5 pb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">
                    User Inputs
                    {inputTemplates.length > 0 && (
                      <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/60 font-normal ml-2">
                        {inputTemplates.length}
                      </span>
                    )}
                  </h2>
                </div>
                <p className="text-xs text-white/30 mt-1">
                  Inputs the user provides per generation (e.g. garment image).
                </p>
              </div>
              <InputTemplateEditor inputs={inputTemplates} onChange={setInputTemplates} />
            </section>

            {/* Section 4: Status */}
            <section className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 space-y-6">
              <h2 className="text-lg font-bold text-white border-b border-white/5 pb-4">Status</h2>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-white font-medium">Active</div>
                  <div className="text-xs text-white/40">Available for new workflows</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`relative w-12 h-7 rounded-full transition-all duration-300 focus:outline-none ${
                    isActive ? 'bg-indigo-500' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform duration-300 shadow-sm ${
                      isActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </section>
          </div>
        </div>
      </motion.form>
    </Layout>
  );
};

export default WorkflowTypeEditorPage;
