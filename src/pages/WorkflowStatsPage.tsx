import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  FolderTree,
  Layers,
  Loader2,
  ShoppingCart,
  XCircle,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import Layout from '../components/Layout';
import { useWorkflowStats } from '../hooks/useWorkflowStats';

const WorkflowStatsPage: React.FC = () => {
  const {
    summary,
    summaryLoading,
    categoryTree,
    uncategorizedCount,
    categoryTreeLoading,
    popularityRows,
    popularityLoading,
    sortField,
    sortDirection,
    handleSort,
  } = useWorkflowStats();

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const statCards = [
    { label: 'Total Workflows', value: summary?.totalWorkflows ?? 0, icon: Layers, color: 'text-indigo-400' },
    { label: 'Active', value: summary?.activeWorkflows ?? 0, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Inactive', value: summary?.inactiveWorkflows ?? 0, icon: XCircle, color: 'text-red-400' },
    { label: 'Coming Soon', value: summary?.comingSoonWorkflows ?? 0, icon: Clock, color: 'text-amber-400' },
    { label: 'Total Purchases', value: summary?.totalPurchases ?? 0, icon: ShoppingCart, color: 'text-purple-400' },
    { label: 'Total Generations', value: summary?.totalGenerations ?? 0, icon: Zap, color: 'text-blue-400' },
    { label: 'Categories', value: summary?.categoryCount ?? 0, icon: FolderTree, color: 'text-orange-400' },
    { label: 'Subcategories', value: summary?.subcategoryCount ?? 0, icon: FolderTree, color: 'text-teal-400' },
  ];

  const coverageBadge = (count: number) => {
    if (count === 0) return 'bg-red-500/10 border border-red-500/20 text-red-400';
    if (count <= 2) return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
    if (count <= 5) return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
    return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
  };

  const sortableHeaders: { field: 'purchases' | 'generations' | 'successRate'; label: string }[] = [
    { field: 'purchases', label: 'Purchases' },
    { field: 'generations', label: 'Generations' },
    { field: 'successRate', label: 'Success Rate' },
  ];

  const SortIcon = ({ field }: { field: 'purchases' | 'generations' | 'successRate' }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return sortDirection === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const rankStyle = (index: number) => {
    if (index === 0) return 'border-l-4 border-l-amber-400';
    if (index === 1) return 'border-l-4 border-l-gray-300';
    if (index === 2) return 'border-l-4 border-l-amber-600';
    return '';
  };

  const rankColor = (index: number) => {
    if (index === 0) return 'text-amber-400 font-bold';
    if (index === 1) return 'text-gray-300 font-bold';
    if (index === 2) return 'text-amber-600 font-bold';
    return 'text-white/40';
  };

  const successRateColor = (rate: number) => {
    if (rate >= 80) return 'text-emerald-400';
    if (rate >= 50) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-indigo-500" />
            Workflow Stats
          </h1>
          <p className="text-white/40 mt-1">Overview of workflow coverage and popularity</p>
        </div>

        {/* Summary stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-24 mb-3" />
                  <div className="h-6 bg-white/5 rounded w-16" />
                </div>
              ))
            : statCards.map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white/5 border border-white/10 rounded-xl p-4"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <card.icon className={`w-4 h-4 ${card.color}`} />
                    <span className="text-xs text-white/40 font-medium">{card.label}</span>
                  </div>
                  <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
                </motion.div>
              ))}
        </div>

        {/* Category Coverage */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Category Coverage</h2>
            <p className="text-white/40 text-sm mt-1">Workflow distribution across categories and subcategories</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            {categoryTreeLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : categoryTree.length === 0 ? (
              <div className="p-12 text-center text-white/20">No categories found</div>
            ) : (
              <div className="divide-y divide-white/5">
                {categoryTree.map((cat) => (
                  <div key={cat.id}>
                    <button
                      onClick={() => toggleCategory(cat.id)}
                      className="w-full flex items-center gap-3 px-6 py-4 hover:bg-white/5 transition-colors text-left"
                    >
                      <motion.div
                        animate={{ rotate: expandedCategories.has(cat.id) ? 90 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronRight className="w-4 h-4 text-white/40" />
                      </motion.div>
                      <span className="text-white font-medium flex-1">{cat.name}</span>
                      <span className="text-white/40 text-sm">{cat.totalWorkflows} workflows</span>
                      <span className="text-white/20 text-sm">({cat.activeWorkflows} active)</span>
                    </button>

                    <AnimatePresence>
                      {expandedCategories.has(cat.id) && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          {cat.subcategories.length === 0 ? (
                            <div className="pl-14 pr-6 py-3 text-white/20 text-sm">No subcategories</div>
                          ) : (
                            cat.subcategories.map((sc) => (
                              <div
                                key={sc.id}
                                className="flex items-center justify-between pl-14 pr-6 py-3 border-t border-white/5"
                              >
                                <span className="text-white/60 text-sm">{sc.name}</span>
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${coverageBadge(sc.workflowCount)}`}>
                                  {sc.workflowCount} workflows
                                </span>
                              </div>
                            ))
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}

                {uncategorizedCount > 0 && (
                  <div className="flex items-center justify-between px-6 py-4">
                    <span className="text-white/40 font-medium">Uncategorized</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${coverageBadge(0)}`}>
                      {uncategorizedCount} workflows
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Workflow Popularity */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Workflow Popularity</h2>
            <p className="text-white/40 text-sm mt-1">Rankings by purchases, generations, and success rate</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            {popularityLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : popularityRows.length === 0 ? (
              <div className="p-12 text-center text-white/20">No workflows found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider w-12">#</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Category</th>
                      {sortableHeaders.map((h) => (
                        <th
                          key={h.field}
                          className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                          onClick={() => handleSort(h.field)}
                        >
                          <div className="flex items-center gap-1.5">
                            {h.label}
                            <SortIcon field={h.field} />
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {popularityRows.map((row, i) => (
                      <motion.tr
                        key={row.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className={`hover:bg-white/5 transition-colors ${rankStyle(i)}`}
                      >
                        <td className={`px-6 py-4 text-sm ${rankColor(i)}`}>{i + 1}</td>
                        <td className="px-6 py-4 text-white font-medium text-sm">{row.name}</td>
                        <td className="px-6 py-4 text-white/60 text-sm">{row.categoryName}</td>
                        <td className="px-6 py-4 text-white/60 text-sm font-semibold">{row.purchases}</td>
                        <td className="px-6 py-4 text-white/60 text-sm font-semibold">{row.generations}</td>
                        <td className={`px-6 py-4 text-sm font-semibold ${successRateColor(row.successRate)}`}>
                          {row.successRate}%
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default WorkflowStatsPage;
