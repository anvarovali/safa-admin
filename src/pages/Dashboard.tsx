import { ChevronRight, FolderTree, LayoutGrid, Workflow } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <Layout>
      <header className="mb-12">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent">
          Welcome, Administrator
        </h2>
        <p className="text-white/40 mt-2">Manage your application content and workflows from here.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Categories" 
          description="Manage top-level content structures" 
          icon={<LayoutGrid className="w-6 h-6 text-indigo-400" />}
          onClick={() => navigate('/categories')}
        />
        <StatCard 
          title="Subcategories" 
          description="Organize styles and variations" 
          icon={<FolderTree className="w-6 h-6 text-purple-400" />}
          onClick={() => navigate('/subcategories')}
        />
        <StatCard 
          title="Workflows" 
          description="Configure AI generation processes" 
          icon={<Workflow className="w-6 h-6 text-rose-400" />}
          onClick={() => navigate('/workflows')}
        />
      </div>
    </Layout>
  );
};

const StatCard: React.FC<{ title: string; description: string; icon: React.ReactNode; onClick: () => void }> = ({ title, description, icon, onClick }) => (
  <div 
    onClick={onClick}
    className="group p-6 rounded-2xl border border-white/5 bg-white/2 hover:bg-white/5 hover:border-white/10 transition-all cursor-pointer overflow-hidden relative"
  >
    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 blur-3xl rounded-full translate-x-12 -translate-y-12 group-hover:bg-indigo-500/10 transition-colors" />
    <div className="mb-4">{icon}</div>
    <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
      {title}
      <ChevronRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
    </h3>
    <p className="text-sm text-white/40 leading-relaxed">{description}</p>
  </div>
);

export default Dashboard;
