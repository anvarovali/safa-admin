import { AnimatePresence, motion } from 'framer-motion';
import { Brain, ChevronDown, ChevronUp, HelpCircle, ImageIcon, Plus, X } from 'lucide-react';
import React, { useState } from 'react';

export interface StepTemplateData {
  step_order: number;
  step_type: 'gpt_prompt_generation' | 'imagen_generate' | 'gpt_question_generation';
  config: Record<string, any>;
}

interface StepTemplateEditorProps {
  steps: StepTemplateData[];
  onChange: (steps: StepTemplateData[]) => void;
  disabled?: boolean;
}

const DEFAULT_GPT_CONFIG = {
  output_key: '',
  model_id: '',
  image_source: 'none',
  system_prompt: '',
  user_prompt: '',
};

const DEFAULT_IMAGEN_CONFIG = {
  output_key: '',
  model_id: '',
  prompt_template: '',
  aspect_ratio: '4:5',
  resolution: '2K',
  output_format: 'png',
};

const DEFAULT_QUESTION_CONFIG = {
  output_key: '',
  model_id: '',
  image_source: 'garment_and_reference',
  system_prompt: '',
  user_prompt: '',
  response_schema: {
    name: 'dynamic_questions',
    strict: true,
    schema: {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question_key: { type: 'string' },
              label: { type: 'string' },
              detected_value: { type: ['string', 'null'] }
            },
            required: ['question_key', 'label', 'detected_value'],
            additionalProperties: false
          }
        }
      },
      required: ['questions'],
      additionalProperties: false
    }
  }
};

const StepTemplateEditor: React.FC<StepTemplateEditorProps> = ({ steps, onChange, disabled = false }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const addStep = (type: 'gpt_prompt_generation' | 'imagen_generate' | 'gpt_question_generation') => {
    let config;
    if (type === 'gpt_prompt_generation') config = { ...DEFAULT_GPT_CONFIG };
    else if (type === 'gpt_question_generation') config = JSON.parse(JSON.stringify(DEFAULT_QUESTION_CONFIG));
    else config = { ...DEFAULT_IMAGEN_CONFIG };
    const newStep: StepTemplateData = {
      step_order: steps.length + 1,
      step_type: type,
      config,
    };
    const updated = [...steps, newStep];
    onChange(updated);
    setExpandedIndex(updated.length - 1);
    setShowAddMenu(false);
  };

  const removeStep = (index: number) => {
    const updated = steps
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, step_order: i + 1 }));
    onChange(updated);
    setExpandedIndex(null);
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= steps.length) return;
    const updated = [...steps];
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    const reordered = updated.map((s, i) => ({ ...s, step_order: i + 1 }));
    onChange(reordered);
    setExpandedIndex(targetIndex);
  };

  const updateConfig = (index: number, key: string, value: string) => {
    const updated = steps.map((s, i) =>
      i === index ? { ...s, config: { ...s.config, [key]: value } } : s
    );
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {/* Step list */}
      <AnimatePresence mode="popLayout">
        {steps.map((step, index) => {
          const isExpanded = expandedIndex === index;
          const isGpt = step.step_type === 'gpt_prompt_generation';
          const isQuestion = step.step_type === 'gpt_question_generation';
          const isImage = step.step_type === 'imagen_generate';

          return (
            <motion.div
              key={`step-${index}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="border border-white/10 rounded-xl overflow-hidden"
            >
              {/* Collapsed summary bar */}
              <div
                className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                  isExpanded ? 'bg-white/[0.06]' : 'bg-white/[0.03] hover:bg-white/[0.05]'
                }`}
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
              >
                <div className="flex items-center gap-3">
                  {/* Step # indigo circle badge */}
                  <span className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-bold text-indigo-400">
                    {step.step_order}
                  </span>
                  {/* Step type chip */}
                  <span
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-medium border ${
                      isGpt
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : isQuestion
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                    }`}
                  >
                    {isGpt ? <Brain className="w-3 h-3" /> : isQuestion ? <HelpCircle className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                    {isGpt ? 'GPT Prompt' : isQuestion ? 'GPT Questions' : 'Image Gen'}
                  </span>
                  {/* Output key in mono */}
                  {step.config?.output_key && (
                    <span className="text-xs font-mono text-white/50">{step.config.output_key}</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {!disabled && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); moveStep(index, 'up'); }}
                        disabled={index === 0}
                        className="p-1 hover:bg-white/10 rounded text-white/30 hover:text-white/60 disabled:opacity-20 transition-colors"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); moveStep(index, 'down'); }}
                        disabled={index === steps.length - 1}
                        className="p-1 hover:bg-white/10 rounded text-white/30 hover:text-white/60 disabled:opacity-20 transition-colors"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeStep(index); }}
                        className="p-1 hover:bg-white/10 rounded text-white/30 hover:text-red-400 transition-colors ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <ChevronDown className={`w-4 h-4 text-white/30 transition-transform ml-1 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
              </div>

              {/* Expanded config fields */}
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-white/5 px-4 py-4 space-y-4 bg-white/[0.02]"
                >
                  {/* output_key */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-white/40">Output Key</label>
                    <input
                      type="text"
                      value={step.config?.output_key || ''}
                      onChange={(e) => updateConfig(index, 'output_key', e.target.value)}
                      disabled={disabled}
                      placeholder="e.g. garment_analysis"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all"
                    />
                  </div>

                  {/* model_id */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-white/40">Model ID</label>
                    <input
                      type="text"
                      value={step.config?.model_id || ''}
                      onChange={(e) => updateConfig(index, 'model_id', e.target.value)}
                      disabled={disabled}
                      placeholder={isGpt ? 'e.g. gpt-5-mini-2025-08-07' : 'e.g. nano-banana-pro'}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all"
                    />
                  </div>

                  {(isGpt || isQuestion) ? (
                    <>
                      {/* image_source */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/40">Image Source</label>
                        <select
                          value={step.config?.image_source || 'none'}
                          onChange={(e) => updateConfig(index, 'image_source', e.target.value)}
                          disabled={disabled}
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all appearance-none cursor-pointer"
                        >
                          <option value="none">None</option>
                          <option value="garment">Garment</option>
                          <option value="reference">Reference</option>
                          <option value="garment_and_reference">Garment + Reference</option>
                        </select>
                      </div>

                      {/* system_prompt */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/40">System Prompt</label>
                        <textarea
                          value={step.config?.system_prompt || ''}
                          onChange={(e) => updateConfig(index, 'system_prompt', e.target.value)}
                          disabled={disabled}
                          rows={6}
                          placeholder="System prompt for the GPT model..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all resize-y"
                        />
                      </div>

                      {/* user_prompt */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/40">User Prompt</label>
                        <textarea
                          value={step.config?.user_prompt || ''}
                          onChange={(e) => updateConfig(index, 'user_prompt', e.target.value)}
                          disabled={disabled}
                          rows={8}
                          placeholder="User prompt template..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all resize-y"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      {/* prompt_template */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/40">
                          Prompt Template
                          <span className="ml-2 text-[10px] text-white/20">Use {'{{placeholder}}'} for variable references</span>
                        </label>
                        <textarea
                          value={step.config?.prompt_template || ''}
                          onChange={(e) => updateConfig(index, 'prompt_template', e.target.value)}
                          disabled={disabled}
                          rows={8}
                          placeholder="e.g. Reference image: {{reference_analysis}}..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all resize-y"
                        />
                      </div>

                      {/* aspect_ratio + resolution + output_format */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-white/40">Aspect Ratio</label>
                          <select
                            value={step.config?.aspect_ratio || '4:5'}
                            onChange={(e) => updateConfig(index, 'aspect_ratio', e.target.value)}
                            disabled={disabled}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all appearance-none cursor-pointer"
                          >
                            <option value="1:1">1:1</option>
                            <option value="3:4">3:4</option>
                            <option value="4:5">4:5</option>
                            <option value="4:3">4:3</option>
                            <option value="9:16">9:16</option>
                            <option value="16:9">16:9</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-white/40">Resolution</label>
                          <select
                            value={step.config?.resolution || '2K'}
                            onChange={(e) => updateConfig(index, 'resolution', e.target.value)}
                            disabled={disabled}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all appearance-none cursor-pointer"
                          >
                            <option value="1K">1K</option>
                            <option value="2K">2K</option>
                            <option value="4K">4K</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-white/40">Output Format</label>
                          <select
                            value={step.config?.output_format || 'png'}
                            onChange={(e) => updateConfig(index, 'output_format', e.target.value)}
                            disabled={disabled}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all appearance-none cursor-pointer"
                          >
                            <option value="png">PNG</option>
                            <option value="jpg">JPG</option>
                            <option value="webp">WebP</option>
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Empty state */}
      {steps.length === 0 && (
        <div className="text-center py-8 text-white/20 text-sm">
          No steps defined. Add a step to build the generation pipeline.
        </div>
      )}

      {/* Add Step — dashed full-width button with popover */}
      {!disabled && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="w-full border-2 border-dashed border-white/10 hover:border-indigo-500/30 rounded-xl py-4 text-sm text-white/40 hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Step
          </button>

          {/* Step type popover */}
          <AnimatePresence>
            {showAddMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowAddMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-20 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => addStep('gpt_prompt_generation')}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition-colors w-full text-left border-b border-white/5"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                      <Brain className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white">GPT Prompt</div>
                      <div className="text-[10px] text-white/30">Text analysis or generation</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => addStep('imagen_generate')}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition-colors w-full text-left border-b border-white/5"
                  >
                    <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 text-purple-400" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white">Image Generation</div>
                      <div className="text-[10px] text-white/30">Generate image from prompt</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => addStep('gpt_question_generation')}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition-colors w-full text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                      <HelpCircle className="w-4 h-4 text-amber-400" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white">GPT Questions</div>
                      <div className="text-[10px] text-white/30">Dynamic user questions from analysis</div>
                    </div>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default StepTemplateEditor;
