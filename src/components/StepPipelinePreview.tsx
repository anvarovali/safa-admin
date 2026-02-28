import { Brain, ChevronRight, HelpCircle, ImageIcon } from 'lucide-react';
import React from 'react';

interface StepPreviewItem {
  step_order: number;
  step_type: 'gpt_prompt_generation' | 'imagen_generate' | 'gpt_question_generation';
  config: Record<string, any>;
}

interface StepPipelinePreviewProps {
  steps: StepPreviewItem[];
}

const StepPipelinePreview: React.FC<StepPipelinePreviewProps> = ({ steps }) => {
  if (steps.length === 0) {
    return (
      <div className="text-xs text-white/20 italic">No steps defined</div>
    );
  }

  const sorted = [...steps].sort((a, b) => a.step_order - b.step_order);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {sorted.map((step, idx) => {
        const isGpt = step.step_type === 'gpt_prompt_generation';
        const isQuestion = step.step_type === 'gpt_question_generation';
        const outputKey = step.config?.output_key || `Step ${step.step_order}`;

        return (
          <React.Fragment key={idx}>
            <div
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border ${
                isGpt
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : isQuestion
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
              }`}
            >
              {isGpt ? (
                <Brain className="w-3 h-3" />
              ) : isQuestion ? (
                <HelpCircle className="w-3 h-3" />
              ) : (
                <ImageIcon className="w-3 h-3" />
              )}
              <span className="font-bold">{isGpt ? 'GPT' : isQuestion ? 'Questions' : 'Image'}</span>
              <span className="text-white/40 font-normal">{outputKey}</span>
            </div>
            {idx < sorted.length - 1 && (
              <ChevronRight className="w-3.5 h-3.5 text-white/20 flex-shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default StepPipelinePreview;
