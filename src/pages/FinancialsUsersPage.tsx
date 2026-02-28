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
  UserProfitability,
} from '../hooks/useFinancials';

const formatUSD = (amount: number) => `$${amount.toFixed(2)}`;

const FinancialsUsersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRange = (searchParams.get('range') as TimeRange) || '30d';
  const [timeRange, setTimeRange] = useState<TimeRange>(initialRange);
  const [pageSize, setPageSize] = useState(20);

  const {
    perUserData,
    loading,
    perUserPage,
    setPerUserPage,
    perUserSort,
    setPerUserSort,
    perUserTotal,
    perUserTotalPages,
  } = useFinancials(timeRange, pageSize);

  const timeRangeOptions: { label: string; value: TimeRange }[] = [
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
    { label: '90 Days', value: '90d' },
    { label: 'All Time', value: 'all' },
  ];

  const SortIcon = ({ field }: { field: keyof UserProfitability }) => {
    if (perUserSort.field !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return perUserSort.dir === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const toggleSort = (field: keyof UserProfitability) => {
    setPerUserSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { field, dir: 'desc' }
    );
    setPerUserPage(0);
  };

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
              Per-User Profitability
            </h1>
            <p className="text-white/40 text-sm mt-0.5">{perUserTotal} users total</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {timeRangeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { setTimeRange(opt.value); setPerUserPage(0); }}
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
                onClick={() => { setPageSize(size); setPerUserPage(0); }}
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
              <p>Loading user profitability...</p>
            </div>
          ) : perUserData.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No user profitability data yet.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">User</th>
                      {([
                        { field: 'revenue' as const, label: 'Revenue' },
                        { field: 'cost' as const, label: 'Cost' },
                        { field: 'profit' as const, label: 'Profit' },
                        { field: 'margin' as const, label: 'Margin' },
                        { field: 'generation_count' as const, label: 'Generations' },
                      ]).map(({ field, label }) => (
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
                      {perUserData.map((row) => (
                        <motion.tr
                          key={row.user_id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className={`hover:bg-white/5 transition-colors ${
                            row.profit < 0 ? 'border-l-2 border-l-red-500' : ''
                          }`}
                        >
                          <td className="px-6 py-4">
                            <Link to={`/users/${row.user_id}`} className="block hover:text-indigo-400 transition-colors">
                              <span className="text-sm text-white font-medium">
                                {row.name}
                                {row.is_test_user && (
                                  <span className="ml-1.5 text-[10px] font-bold uppercase text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">Test</span>
                                )}
                              </span>
                              {row.email && <p className="text-xs text-white/30 mt-0.5">{row.email}</p>}
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-sm text-emerald-400 font-mono">{formatUSD(row.revenue)}</td>
                          <td className="px-6 py-4 text-sm text-red-400 font-mono">{formatUSD(row.cost)}</td>
                          <td className={`px-6 py-4 text-sm font-mono font-semibold ${row.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {formatUSD(row.profit)}
                          </td>
                          <td className={`px-6 py-4 text-sm font-mono ${row.margin >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {row.margin.toFixed(1)}%
                          </td>
                          <td className="px-6 py-4 text-sm text-white/60">{row.generation_count}</td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {perUserTotalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
                  <button
                    onClick={() => setPerUserPage((p) => Math.max(0, p - 1))}
                    disabled={perUserPage === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-white/40 text-sm">
                    Page {perUserPage + 1} of {perUserTotalPages}
                  </span>
                  <button
                    onClick={() => setPerUserPage((p) => Math.min(perUserTotalPages - 1, p + 1))}
                    disabled={perUserPage >= perUserTotalPages - 1}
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

export default FinancialsUsersPage;
