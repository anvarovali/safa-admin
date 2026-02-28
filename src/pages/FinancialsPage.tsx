import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  DollarSign,
  FlaskConical,
  Image,
  Loader2,
  Plus,
  Save,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useExchangeRates } from '../hooks/useExchangeRates';
import {
  useFinancials,
  TimeRange,
} from '../hooks/useFinancials';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatUSD = (amount: number) =>
  `$${amount.toFixed(2)}`;

const formatRate = (rate: number) =>
  rate.toLocaleString('en-US', { maximumFractionDigits: 0 });

const getTodayString = () => new Date().toISOString().split('T')[0];

const FinancialsPage: React.FC = () => {
  const { rates, loading: ratesLoading, addRate, getCurrentRate } = useExchangeRates();
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const {
    summary,
    perUserData,
    perGenerationData,
    loading: financialsLoading,
    perUserTotal,
    perGenTotal,
  } = useFinancials(timeRange, 20);

  // Exchange rate modal state
  const [showAddRateModal, setShowAddRateModal] = useState(false);
  const [newRateDate, setNewRateDate] = useState(getTodayString());
  const [newRateValue, setNewRateValue] = useState('');
  const [rateSaving, setRateSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const currentRate = getCurrentRate();
  const today = getTodayString();
  const hasRateForToday = currentRate?.rate_date === today;
  const displayedRates = rates.slice(0, 5);
  const previewUserData = perUserData.slice(0, 5);
  const previewGenData = perGenerationData.slice(0, 20);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddRate = async () => {
    if (!newRateValue.trim()) return;
    const rate = parseFloat(newRateValue);
    if (isNaN(rate) || rate <= 0) {
      showToast('Please enter a valid exchange rate', 'error');
      return;
    }
    setRateSaving(true);
    const result = await addRate(newRateDate, rate);
    setRateSaving(false);
    if (result.success) {
      showToast('Exchange rate added successfully', 'success');
      setShowAddRateModal(false);
      setNewRateValue('');
      setNewRateDate(getTodayString());
    } else {
      showToast(result.error || 'Failed to add exchange rate', 'error');
    }
  };

  const timeRangeOptions: { label: string; value: TimeRange }[] = [
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
    { label: '90 Days', value: '90d' },
    { label: 'All Time', value: 'all' },
  ];

  const statCards = summary
    ? [
        { label: 'Total Revenue', value: formatUSD(summary.totalRevenue), icon: DollarSign, color: 'text-emerald-400' },
        { label: 'Total Cost', value: formatUSD(summary.totalCost), icon: TrendingDown, color: 'text-red-400' },
        { label: 'Net Profit', value: formatUSD(summary.netProfit), icon: TrendingUp, color: summary.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400' },
        { label: 'Avg Profit/User', value: formatUSD(summary.avgProfitPerUser), icon: Users, color: 'text-indigo-400' },
        { label: 'Avg Cost/Gen', value: formatUSD(summary.avgCostPerGeneration), icon: Image, color: 'text-orange-400' },
        { label: 'Test User Loss', value: formatUSD(summary.testUserCost), icon: FlaskConical, color: 'text-amber-400' },
      ]
    : [];

  // Revenue/cost breakdown bar percentages
  const maxRevBar = summary ? Math.max(summary.paidRevenue, summary.giftLoss, summary.purchaseRevenue, 0.01) : 1;
  const maxCostBar = summary ? Math.max(summary.gptCost, summary.kieCost, summary.batchCost, 0.01) : 1;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <DollarSign className="w-8 h-8 text-emerald-500" />
            Financials
          </h1>
          <p className="text-white/40 mt-1">Revenue, costs, and profitability analytics</p>
        </div>

        {/* Exchange Rates Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Calendar className="w-6 h-6 text-indigo-500" />
              Exchange Rates
            </h2>
            <button
              onClick={() => setShowAddRateModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Rate
            </button>
          </div>

          {/* Warning banner if no rate for today */}
          {!ratesLoading && !hasRateForToday && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl"
            >
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <span className="text-sm text-amber-400">No exchange rate set for today. Using latest available rate.</span>
            </motion.div>
          )}

          {/* Current rate display */}
          {currentRate && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-xl p-6"
            >
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-sm text-white/40 mb-1">Current Exchange Rate</p>
                  <p className="text-3xl font-bold text-white">
                    1 USD = <span className="text-emerald-400">{formatRate(currentRate.uzs_per_usd)}</span> UZS
                  </p>
                </div>
                <span className="ml-auto px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs text-white/40">
                  {formatDate(currentRate.rate_date)}
                </span>
              </div>
            </motion.div>
          )}

          {/* Rate history table */}
          {!ratesLoading && rates.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Rate (UZS/USD)</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Added By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {displayedRates.map((rate) => (
                      <tr
                        key={rate.id}
                        className={`hover:bg-white/5 transition-colors ${
                          rate.rate_date === today ? 'border-l-2 border-l-indigo-500' : ''
                        }`}
                      >
                        <td className="px-6 py-4 text-white/60 text-sm">{formatDate(rate.rate_date)}</td>
                        <td className="px-6 py-4 text-white font-mono text-sm">{formatRate(rate.uzs_per_usd)}</td>
                        <td className="px-6 py-4 text-white/40 text-sm">{rate.admin_name || '--'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rates.length > 5 && (
                <div className="px-6 py-3 border-t border-white/5">
                  <Link to="/financials/exchange-rates" className="inline-flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                    See All ({rates.length}) <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {ratesLoading && (
            <div className="p-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            </div>
          )}
        </div>

        {/* Time Filter Bar */}
        <div className="flex gap-2 items-center">
          {timeRangeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTimeRange(opt.value)}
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {financialsLoading
            ? Array.from({ length: 6 }).map((_, i) => (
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

        {/* Revenue/Cost Breakdown */}
        {summary && !financialsLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Revenue Breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-xl p-6"
            >
              <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">Revenue Breakdown</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">Paid</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.paidRevenue / maxRevBar) * 100}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-emerald-500"
                    />
                  </div>
                  <span className="text-sm text-emerald-400 w-20 text-right font-mono">{formatUSD(summary.paidRevenue)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">Gift Loss</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.giftLoss / maxRevBar) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                      className="h-full rounded-full bg-amber-500"
                    />
                  </div>
                  <span className="text-sm text-amber-400 w-20 text-right font-mono">{formatUSD(summary.giftLoss)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">Purchases</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.purchaseRevenue / maxRevBar) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                      className="h-full rounded-full bg-cyan-500"
                    />
                  </div>
                  <span className="text-sm text-cyan-400 w-20 text-right font-mono">{formatUSD(summary.purchaseRevenue)}</span>
                </div>
              </div>
            </motion.div>

            {/* Cost Breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/5 border border-white/10 rounded-xl p-6"
            >
              <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">Cost Breakdown</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">GPT</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.gptCost / maxCostBar) * 100}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-blue-500"
                    />
                  </div>
                  <span className="text-sm text-blue-400 w-20 text-right font-mono">{formatUSD(summary.gptCost)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">KIE</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.kieCost / maxCostBar) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                      className="h-full rounded-full bg-purple-500"
                    />
                  </div>
                  <span className="text-sm text-purple-400 w-20 text-right font-mono">{formatUSD(summary.kieCost)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white/60 w-24">Batch</span>
                  <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(summary.batchCost / maxCostBar) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                      className="h-full rounded-full bg-orange-500"
                    />
                  </div>
                  <span className="text-sm text-orange-400 w-20 text-right font-mono">{formatUSD(summary.batchCost)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Per-User Profitability Table */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Per-User Profitability</h2>
            <p className="text-white/40 text-sm mt-1">Revenue, cost, and profit per user</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {financialsLoading ? (
              <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p>Loading user profitability...</p>
              </div>
            ) : previewUserData.length === 0 ? (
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
                        {(['Revenue', 'Cost', 'Profit', 'Margin', 'Generations'] as const).map((label) => (
                          <th
                            key={label}
                            className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider"
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      <AnimatePresence mode="popLayout">
                        {previewUserData.map((row) => (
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

                {perUserTotal > 5 && (
                  <div className="px-6 py-3 border-t border-white/5">
                    <Link to={`/financials/users?range=${timeRange}`} className="inline-flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                      See All ({perUserTotal}) <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Per-Generation Cost Table */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Per-Generation Costs</h2>
            <p className="text-white/40 text-sm mt-1">Cost breakdown for each generation</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
            {financialsLoading ? (
              <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p>Loading generation costs...</p>
              </div>
            ) : previewGenData.length === 0 ? (
              <div className="p-20 text-center text-white/20">
                <p>No generation cost data yet.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5">
                        {['Date', 'User', 'Workflow', 'Image Analysis', 'Image Generation', 'Total', 'Charged', 'Profit'].map((label) => (
                          <th
                            key={label}
                            className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider"
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      <AnimatePresence mode="popLayout">
                        {previewGenData.map((row) => (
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

                {perGenTotal > 20 && (
                  <div className="px-6 py-3 border-t border-white/5">
                    <Link to={`/financials/generations?range=${timeRange}`} className="inline-flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                      See All ({perGenTotal}) <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add Rate Modal */}
      <AnimatePresence>
        {showAddRateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAddRateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">Add Exchange Rate</h2>
                <button
                  onClick={() => setShowAddRateModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Date</label>
                  <input
                    type="date"
                    value={newRateDate}
                    onChange={(e) => setNewRateDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
                    Rate (1 USD = ? UZS)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newRateValue}
                    onChange={(e) => setNewRateValue(e.target.value)}
                    placeholder="12800"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-white/20"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
                <button
                  onClick={() => setShowAddRateModal(false)}
                  className="px-4 py-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddRate}
                  disabled={rateSaving || !newRateValue.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {rateSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-6 right-6 z-50 px-6 py-3 rounded-xl font-medium shadow-lg ${
              toast.type === 'success'
                ? 'bg-emerald-500/90 text-white'
                : 'bg-red-500/90 text-white'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default FinancialsPage;
