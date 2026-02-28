import { Boxes, ChevronDown } from 'lucide-react';
import React, { useState } from 'react';
import { WorkflowType } from '../hooks/useWorkflowTypes';
import StepPipelinePreview from './StepPipelinePreview';

interface WorkflowTypeSelectorProps {
  selectedTypeId: string | null;
  onSelect: (typeId: string) => void;
  types: WorkflowType[];
  loading?: boolean;
  disabled?: boolean;
}

const WorkflowTypeSelector: React.FC<WorkflowTypeSelectorProps> = ({
  selectedTypeId,
  onSelect,
  types,
  loading = false,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const activeTypes = types.filter(t => t.is_active);
  const selectedType = types.find(t => t.id === selectedTypeId);
  const isDisabled = disabled || loading || activeTypes.length === 0;

  const placeholderText = loading
    ? 'Loading types...'
    : activeTypes.length === 0
      ? 'No types available'
      : 'Select a workflow type...';

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-white/60 flex items-center gap-2">
        <Boxes className="w-4 h-4" />
        Workflow Type
      </label>

      {/* Dropdown */}
      <div className="relative">
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between bg-white/5 border rounded-xl px-4 py-3 text-left transition-all ${
            isOpen ? 'border-indigo-500/50 ring-1 ring-indigo-500/50' : 'border-white/10'
          } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-white/20 cursor-pointer'}`}
        >
          <span className={selectedType ? 'text-white' : 'text-white/30'}>
            {selectedType
              ? `${selectedType.names.en} (${selectedType.slug})`
              : placeholderText}
          </span>
          <ChevronDown className={`w-4 h-4 text-white/40 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && !isDisabled && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
              {activeTypes.map(type => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => {
                    onSelect(type.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-b-0 ${
                    type.id === selectedTypeId ? 'bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-white font-medium">{type.names.en}</span>
                      <span className="ml-2 text-xs font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                        {type.slug}
                      </span>
                    </div>
                    <span className="text-[10px] text-white/30">
                      {type.step_templates.length} steps
                    </span>
                  </div>
                  {type.names.uz && (
                    <div className="text-xs text-white/40 mt-0.5">{type.names.uz}</div>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pipeline Preview */}
      {selectedType && (
        <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 mt-3">
          <div className="text-[10px] uppercase tracking-wider text-white/30 mb-2">Pipeline Preview</div>
          <StepPipelinePreview steps={selectedType.step_templates} />
        </div>
      )}
    </div>
  );
};

export default WorkflowTypeSelector;
