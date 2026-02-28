import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Layers,
  Loader2,
  Search,
  Users,
  X,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useGenerations, useCapacity } from '../hooks/useGenerations';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatDateTime = (date: string) =>
  `${formatDate(date)} ${new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

const formatDuration = (seconds: number | null) => {
  if (seconds === null) return '--';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
};

const GenerationsPage: React.FC = () => {
  const {
    summary,
    summaryLoading,
    generations,
    generationsLoading,
    workflowBreakdown,
    workflowBreakdownLoading,
    statusDistribution,
    statusDistributionLoading,
    filter,
    setFilter,
    sortField,
    sortDirection,
    handleSort,
    searchTerm,
    setSearchTerm,
    page,
    totalPages,
    goToNextPage,
    goToPrevPage,
  } = useGenerations();

  const { activeCount, maxConcurrent, capacityLoading } = useCapacity();

  const [visibleImages, setVisibleImages] = useState<Record<string, boolean>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filterChips: { label: string; value: 'all' | 'completed' | 'failed' | 'processing' | 'pending' | 'queued' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Completed', value: 'completed' },
    { label: 'Failed', value: 'failed' },
    { label: 'Processing', value: 'processing' },
    { label: 'Pending', value: 'pending' },
    { label: 'Queued', value: 'queued' },
  ];

  const statusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
      case 'failed':
        return 'bg-red-500/10 border border-red-500/20 text-red-400';
      case 'processing':
        return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
      case 'pending':
        return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
      case 'queued':
        return 'bg-purple-500/10 border border-purple-500/20 text-purple-400';
      default:
        return 'bg-white/5 border border-white/10 text-white/40';
    }
  };

  const statusBarColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500';
      case 'failed': return 'bg-red-500';
      case 'processing': return 'bg-blue-500';
      case 'pending': return 'bg-amber-500';
      case 'queued': return 'bg-purple-500';
      default: return 'bg-white/20';
    }
  };

  const successRateColor = (rate: number) => {
    if (rate >= 80) return 'text-emerald-400';
    if (rate >= 50) return 'text-amber-400';
    return 'text-red-400';
  };

  type GenSortField = 'created_at' | 'status';

  const SortIcon = ({ field }: { field: GenSortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return sortDirection === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const statCards = [
    { label: 'Total Generations', value: summary?.totalGenerations ?? 0, icon: Layers, color: 'text-indigo-400' },
    { label: 'Completed', value: summary?.completedCount ?? 0, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Failed', value: summary?.failedCount ?? 0, icon: AlertTriangle, color: 'text-red-400' },
    { label: 'In Progress', value: summary?.inProgressCount ?? 0, icon: Loader2, color: 'text-blue-400' },
    { label: 'Success Rate', value: summary ? `${summary.successRate}%` : '0%', icon: Zap, color: 'text-purple-400' },
    { label: 'Avg Processing Time', value: summary ? formatDuration(summary.avgProcessingTime) : '--', icon: Clock, color: 'text-amber-400' },
    { label: 'Unique Users', value: summary?.uniqueUsers ?? 0, icon: Users, color: 'text-teal-400' },
    { label: 'Today', value: summary?.todayCount ?? 0, icon: Zap, color: 'text-orange-400' },
  ];

  const maxStatusCount = statusDistribution.length > 0
    ? Math.max(...statusDistribution.map((s) => s.count), 1)
    : 1;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Layers className="w-8 h-8 text-indigo-500" />
            Generations
          </h1>
          <p className="text-white/40 mt-1">All AI generation activity and statistics</p>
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

        {/* Capacity Indicator */}
        {!capacityLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 border border-white/10 rounded-xl p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Zap className={`w-4 h-4 ${
                  activeCount / maxConcurrent > 0.85 ? 'text-red-400' :
                  activeCount / maxConcurrent >= 0.5 ? 'text-amber-400' : 'text-green-400'
                }`} />
                <span className="text-sm font-medium text-white/60">Active Generations</span>
              </div>
              <span className={`text-lg font-bold ${
                activeCount / maxConcurrent > 0.85 ? 'text-red-400' :
                activeCount / maxConcurrent >= 0.5 ? 'text-amber-400' : 'text-green-400'
              }`}>
                {activeCount} / {maxConcurrent}
              </span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((activeCount / maxConcurrent) * 100, 100)}%` }}
                transition={{ duration: 0.6 }}
                className={`h-full rounded-full ${
                  activeCount / maxConcurrent > 0.85 ? 'bg-red-500' :
                  activeCount / maxConcurrent >= 0.5 ? 'bg-amber-500' : 'bg-green-500'
                }`}
              />
            </div>
          </motion.div>
        )}

        {/* Status Distribution */}
        {!statusDistributionLoading && statusDistribution.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 border border-white/10 rounded-xl p-6"
          >
            <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">Status Distribution</h3>
            <div className="space-y-3">
              {statusDistribution.map((item, idx) => {
                const pct = maxStatusCount > 0 ? (item.count / maxStatusCount) * 100 : 0;
                return (
                  <div key={item.status} className="flex items-center gap-3">
                    <span className="text-sm text-white/60 w-24 capitalize">{item.status}</span>
                    <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.1 }}
                        className={`h-full rounded-full ${statusBarColor(item.status)}`}
                      />
                    </div>
                    <span className="text-sm text-white/40 w-10 text-right">{item.count}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Generations by Workflow */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Generations by Workflow</h2>
            <p className="text-white/40 text-sm mt-1">Breakdown per workflow with success rates</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            {workflowBreakdownLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : workflowBreakdown.length === 0 ? (
              <div className="p-12 text-center text-white/20">No generation data yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Count</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Completed</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Failed</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Success Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {workflowBreakdown.map((wf, i) => (
                      <motion.tr
                        key={wf.workflow_id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className="hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4 text-white font-medium text-sm">
                          {wf.workflow_name}
                          {wf.workflow_name === 'Free Style' && (
                            <span className="ml-1.5 px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">Free Style</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white/60 text-sm">{wf.count}</td>
                        <td className="px-6 py-4 text-emerald-400 text-sm">{wf.completed}</td>
                        <td className="px-6 py-4 text-red-400 text-sm">{wf.failed}</td>
                        <td className={`px-6 py-4 text-sm font-semibold ${successRateColor(wf.success_rate)}`}>
                          {wf.success_rate}%
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative group flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
            <input
              type="text"
              placeholder="Search by user, workflow, or error..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
            />
          </div>
          <div className="flex gap-2 items-center">
            {filterChips.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  filter === f.value
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main generations table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {generationsLoading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading generations...</p>
            </div>
          ) : generations.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No generations found.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th
                        className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                        onClick={() => handleSort('created_at')}
                      >
                        <div className="flex items-center gap-1.5">
                          Date
                          <SortIcon field="created_at" />
                        </div>
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">User</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                      <th
                        className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                        onClick={() => handleSort('status')}
                      >
                        <div className="flex items-center gap-1.5">
                          Status
                          <SortIcon field="status" />
                        </div>
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Time</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Error</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {generations.map((row) => (
                        <motion.tr
                          key={row.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className={`hover:bg-white/5 transition-colors ${
                            row.status === 'failed' ? 'border-l-2 border-l-red-500/50' : ''
                          }`}
                        >
                          <td className="px-6 py-4 text-white/60 text-sm whitespace-nowrap">
                            {formatDateTime(row.created_at)}
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              to={`/users/${row.user_id}`}
                              className="text-white hover:text-indigo-400 transition-colors font-medium text-sm"
                            >
                              {row.user_name}
                            </Link>
                            {row.user_email && (
                              <p className="text-white/30 text-xs mt-0.5">{row.user_email}</p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-white/60 text-sm">
                            {row.workflow_name}
                            {row.workflow_name === 'Free Style' && (
                              <span className="ml-1.5 px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">Free Style</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusBadge(row.status)}`}>
                              {row.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-white/60 text-sm">
                            {formatDuration(row.processing_time)}
                          </td>
                          <td className="px-6 py-4 text-red-400/60 text-sm max-w-[200px]">
                            {row.error_message ? (
                              <span className="line-clamp-2" title={row.error_message}>
                                {row.error_message}
                              </span>
                            ) : (
                              <span className="text-white/20">--</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <ImageReveal
                              url={row.output_image_url}
                              id={`out-${row.id}`}
                              visible={visibleImages}
                              setVisible={setVisibleImages}
                              onClickImage={(url) => setLightboxUrl(url)}
                            />
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
                  <button
                    onClick={goToPrevPage}
                    disabled={page === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="text-white/40 text-sm">
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    onClick={goToNextPage}
                    disabled={page >= totalPages - 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ImageLightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </Layout>
  );
};

/* --- Sub-components --- */

const ImageReveal: React.FC<{
  url: string | null;
  id: string;
  visible: Record<string, boolean>;
  setVisible: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onClickImage?: (url: string) => void;
}> = ({ url, id, visible, setVisible, onClickImage }) => {
  if (!url) return <span className="text-white/20">--</span>;

  if (visible[id]) {
    return (
      <motion.img
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        src={url}
        className="w-16 h-16 object-cover rounded-lg border border-white/10 cursor-pointer hover:border-indigo-500/50 transition-colors"
        onClick={() => onClickImage?.(url)}
      />
    );
  }

  return (
    <button
      onClick={() => setVisible((prev) => ({ ...prev, [id]: true }))}
      className="w-16 h-16 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors"
    >
      <Eye className="w-4 h-4 text-white/40" />
    </button>
  );
};

const ImageLightbox: React.FC<{
  url: string | null;
  onClose: () => void;
}> = ({ url, onClose }) => (
  <AnimatePresence>
    {url && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.img
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
          src={url}
          className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
          onClick={(e) => e.stopPropagation()}
        />
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-white/60 hover:text-white transition-colors"
        >
          <X className="w-8 h-8" />
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);

export default GenerationsPage;
