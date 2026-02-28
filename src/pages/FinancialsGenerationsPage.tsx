import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  DollarSign,
  Loader2,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import {
  useFinancials,
  TimeRange,
  GenerationCostRow,
} from '../hooks/useFinancials';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatUSD = (amount: number) => `$${amount.toFixed(2)}`;

const FinancialsGenerationsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRange = (searchParams.get('range') as TimeRange) || '30d';
  const [timeRange, setTimeRange] = useState<TimeRange>(initialRange);
  const [pageSize, setPageSize] = useState(20);

  const {
    perGenerationData,
    loading,
    perGenPage,
    setPerGenPage,
    perGenSort,
    setPerGenSort,
    perGenTotal,
    perGenTotalPages,
  } = useFinancials(timeRange, pageSize);

  const timeRangeOptions: { label: string; value: TimeRange }[] = [
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
    { label: '90 Days', value: '90d' },
    { label: 'All Time', value: 'all' },
  ];

  const SortIcon = ({ field }: { field: keyof GenerationCostRow }) => {
    if (perGenSort.field !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return perGenSort.dir === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const toggleSort = (field: keyof GenerationCostRow) => {
    setPerGenSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { field, dir: 'desc' }
    );
    setPerGenPage(0);
  };

  const columns: { field: keyof GenerationCostRow; label: string }[] = [
    { field: 'created_at', label: 'Date' },
    { field: 'user_name', label: 'User' },
    { field: 'workflow_name', label: 'Workflow' },
    { field: 'gpt_cost', label: 'Image Analysis' },
    { field: 'kie_cost', label: 'Image Generation' },
    { field: 'total_cost', label: 'Total' },
    { field: 'charged_usd', label: 'Charged' },
    { field: 'profit', label: 'Profit' },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            to="/financials"
            className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <DollarSign className="w-7 h-7 text-emerald-500" />
              Per-Generation Costs
            </h1>
            <p className="text-white/40 text-sm mt-0.5">{perGenTotal} entries total</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {timeRangeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { setTimeRange(opt.value); setPerGenPage(0); }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  timeRange === opt.value
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/40">Per page:</span>
            {[20, 30, 50].map((size) => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPerGenPage(0); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  pageSize === size
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading generation costs...</p>
            </div>
          ) : perGenerationData.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No generation cost data yet.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      {columns.map(({ field, label }) => (
                        <th
                          key={field}
                          className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                          onClick={() => toggleSort(field)}
                        >
                          <div className="flex items-center gap-1.5">
                            {label}
                            <SortIcon field={field} />
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {perGenerationData.map((row) => (
                        <motion.tr
                          key={row.generation_id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/5 transition-colors"
                        >
                          <td className="px-6 py-4 text-white/60 text-sm whitespace-nowrap">{formatDate(row.created_at)}</td>
                          <td className="px-6 py-4 text-sm font-medium">
                            <Link to={`/users/${row.user_id}`} className="text-white hover:text-indigo-400 transition-colors">
                              {row.user_name}
                              {row.is_test_user && (
                                <span className="ml-1.5 text-[10px] font-bold uppercase text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">Test</span>
                              )}
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-white/60 text-sm" title={row.workflow_name}>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              row.row_type === 'purchase'
                                ? 'bg-cyan-500/10 text-cyan-400'
                                : 'bg-indigo-500/10 text-indigo-400'
                            }`}>
                              {row.row_type === 'purchase' ? 'Purchase' : 'Generation'}
                            </span>
                            {row.workflow_name === 'Free Style' && (
                              <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-500/10 text-purple-400">Free Style</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-blue-400 text-sm font-mono cursor-default" title={row.gpt_model_name || undefined}>{formatUSD(row.gpt_cost)}</td>
                          <td className="px-6 py-4 text-purple-400 text-sm font-mono cursor-default" title={row.kie_model_name || undefined}>{formatUSD(row.kie_cost)}</td>
                          <td className="px-6 py-4 text-white text-sm font-mono font-semibold">{formatUSD(row.total_cost)}</td>
                          <td className="px-6 py-4 text-emerald-400 text-sm font-mono">{formatUSD(row.charged_usd)}</td>
                          <td className={`px-6 py-4 text-sm font-mono font-semibold ${row.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {row.profit >= 0 ? '+' : ''}{formatUSD(row.profit)}
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {perGenTotalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
                  <button
                    onClick={() => setPerGenPage((p) => Math.max(0, p - 1))}
                    disabled={perGenPage === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-white/40 text-sm">
                    Page {perGenPage + 1} of {perGenTotalPages}
                  </span>
                  <button
                    onClick={() => setPerGenPage((p) => Math.min(perGenTotalPages - 1, p + 1))}
                    disabled={perGenPage >= perGenTotalPages - 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default FinancialsGenerationsPage;
