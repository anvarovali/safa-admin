import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import React from 'react';

export interface InputTemplateData {
  input_type: string;
  label: string;
  param_key: string;
  is_required: boolean;
  sort_order: number;
  config: Record<string, any> | null;
}

interface InputTemplateEditorProps {
  inputs: InputTemplateData[];
  onChange: (inputs: InputTemplateData[]) => void;
  disabled?: boolean;
}

const INPUT_TYPES = ['image', 'text', 'select'];

const InputTemplateEditor: React.FC<InputTemplateEditorProps> = ({ inputs, onChange, disabled = false }) => {
  const addInput = () => {
    const newInput: InputTemplateData = {
      input_type: 'image',
      label: '',
      param_key: '',
      is_required: true,
      sort_order: inputs.length + 1,
      config: null,
    };
    onChange([...inputs, newInput]);
  };

  const removeInput = (index: number) => {
    const updated = inputs
      .filter((_, i) => i !== index)
      .map((inp, i) => ({ ...inp, sort_order: i + 1 }));
    onChange(updated);
  };

  const updateInput = (index: number, field: keyof InputTemplateData, value: any) => {
    const updated = inputs.map((inp, i) =>
      i === index ? { ...inp, [field]: value } : inp
    );
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {inputs.map((input, index) => (
          <motion.div
            key={`input-${index}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative bg-white/5 border border-white/10 rounded-xl p-4 space-y-3"
          >
            {/* Delete X in top-right */}
            {!disabled && (
              <button
                type="button"
                onClick={() => removeInput(index)}
                className="absolute top-3 right-3 p-1 hover:bg-white/10 rounded text-white/20 hover:text-red-400 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* param_key */}
            <div className="space-y-1">
              <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider">Param Key</label>
              <input
                type="text"
                value={input.param_key}
                onChange={(e) => updateInput(index, 'param_key', e.target.value)}
                disabled={disabled}
                placeholder="garment_image"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all"
              />
            </div>

            {/* label */}
            <div className="space-y-1">
              <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider">Label</label>
              <input
                type="text"
                value={input.label}
                onChange={(e) => updateInput(index, 'label', e.target.value)}
                disabled={disabled}
                placeholder="Upload Garment"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all"
              />
            </div>

            <div className="flex items-center gap-4">
              {/* input_type */}
              <div className="space-y-1 flex-1">
                <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider">Type</label>
                <select
                  value={input.input_type}
                  onChange={(e) => updateInput(index, 'input_type', e.target.value)}
                  disabled={disabled}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/50 disabled:opacity-50 transition-all appearance-none cursor-pointer"
                >
                  {INPUT_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* required toggle */}
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider">Required</label>
                <button
                  type="button"
                  onClick={() => !disabled && updateInput(index, 'is_required', !input.is_required)}
                  disabled={disabled}
                  className={`relative w-10 h-6 rounded-full transition-all duration-300 focus:outline-none ${
                    input.is_required ? 'bg-indigo-500' : 'bg-white/10'
                  } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div
                    className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 shadow-sm ${
                      input.is_required ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Empty state */}
      {inputs.length === 0 && (
        <div className="text-center py-6 text-white/20 text-sm">
          No input templates defined.
        </div>
      )}

      {/* Add Input — dashed button */}
      {!disabled && (
        <button
          type="button"
          onClick={addInput}
          className="w-full border-2 border-dashed border-white/10 hover:border-indigo-500/30 rounded-xl py-3 text-sm text-white/40 hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Input
        </button>
      )}
    </div>
  );
};

export default InputTemplateEditor;
