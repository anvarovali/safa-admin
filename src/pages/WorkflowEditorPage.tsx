import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import WorkflowBatchForm from '../components/WorkflowBatchForm';
import WorkflowForm from '../components/WorkflowForm';
import { useAuth } from '../context/AuthContext';
import { useAIModels } from '../hooks/useAIModels';
import { useCategories } from '../hooks/useCategories';
import { useSubcategories } from '../hooks/useSubcategories';
import { useWorkflows } from '../hooks/useWorkflows';

const WorkflowEditorPage: React.FC = () => {
  const { hasPermission } = useAuth();
  if (!hasPermission('workflows', 'manage')) return <Navigate to="/workflows" replace />;
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { workflows, createWorkflow, updateWorkflow } = useWorkflows();
  const { categories } = useCategories();
  const { subcategories } = useSubcategories();
  const { models: aiModels } = useAIModels();

  const isNewWorkflow = !id;
  const [initialData, setInitialData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id && workflows.length > 0) {
      const workflow = workflows.find(w => w.id === id);
      if (workflow) {
        setInitialData(workflow);
      }
      setLoading(false);
    } else if (!id) {
      setLoading(false);
    }
  }, [id, workflows]);

  const handleSubmit = async (data: any, modelConfigs: { id: string; cost: number }[]) => {
    try {
      if (id) {
        await updateWorkflow(id, data, modelConfigs);
      } else {
        // New workflows are created via WorkflowBatchForm, not here.
        // This branch exists only as a fallback.
        await createWorkflow(data, modelConfigs, data.workflow_type_id || '');
      }
      navigate('/workflows');
    } catch (error) {
      console.error('Failed to save workflow:', error);
      alert('Failed to save workflow. Please try again.');
    }
  };

  const handleCancel = () => {
    navigate('/workflows');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]">
        <div className="w-12 h-12 border-4 border-rose-500/20 border-t-rose-500 rounded-full animate-spin" />
      </div>
    );
  }

  // New workflow: show batch form
  if (isNewWorkflow) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] px-8 py-12">
        <WorkflowBatchForm onBack={handleCancel} />
      </div>
    );
  }

  // Editing existing workflow: show original form
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <WorkflowForm
        initialData={initialData}
        onSubmit={handleSubmit}
        onBack={handleCancel}
        categories={categories}
        subcategories={subcategories}
        aiModels={aiModels}
      />
    </div>
  );
};

export default WorkflowEditorPage;
