import React, { useState, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  Eye,
  Calendar,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
  XCircle,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Percent,
  ShoppingCart,
  Heart,
  Layers,
  Smartphone,
  Zap,
  X,
  FlaskConical,
  Star,
} from 'lucide-react';
import Layout from '../components/Layout';
import TopUpForm from '../components/TopUpForm';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { useCreditTiers } from '../hooks/useCreditTiers';
import { useExchangeRates } from '../hooks/useExchangeRates';
import { useUserDetail } from '../hooks/useUserDetail';
import { User } from '../hooks/useUsers';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatDateTime = (date: string) =>
  `${formatDate(date)} ${new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

const TABS = ['Generation History', 'Transactions', 'Purchased Workflows', 'Financials', 'Ratings'] as const;

const UserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('users', 'manage');
  const { activeTiers } = useCreditTiers();
  const { getCurrentRate } = useExchangeRates();
  const { success, error: toastError } = useToast();

  const {
    user,
    userLoading,
    userError,
    stats,
    statsLoading,
    generations,
    generationsLoading,
    hasMoreGenerations,
    loadMoreGenerations,
    transactions,
    transactionsLoading,
    transactionFilter,
    setTransactionFilter,
    fetchTransactions,
    purchasedWorkflows,
    purchasedWorkflowsLoading,
    fetchPurchasedWorkflows,
    topUpCredits,
    toggleTestUser,
    financials,
    financialsLoading,
    generationCosts,
    fetchUserFinancials,
    userRatings,
    userRatingsLoading,
    fetchUserRatings,
  } = useUserDetail(id!);

  const [activeTab, setActiveTab] = useState(0);
  const [showTopUp, setShowTopUp] = useState(false);
  const [visibleImages, setVisibleImages] = useState<Record<string, boolean>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const initializedTabs = useRef<Set<number>>(new Set([0]));

  const handleTabChange = useCallback((index: number) => {
    setActiveTab(index);
    if (!initializedTabs.current.has(index)) {
      initializedTabs.current.add(index);
      if (index === 1) fetchTransactions();
      if (index === 2) fetchPurchasedWorkflows();
      if (index === 3) fetchUserFinancials();
      if (index === 4) fetchUserRatings();
    }
  }, [fetchTransactions, fetchPurchasedWorkflows, fetchUserFinancials, fetchUserRatings]);

  const handleTopUp = async (userId: string, amount: number, description: string, metadata?: Record<string, any>) => {
    const result = await topUpCredits(amount, description, metadata);
    if (result.success) {
      success(`Successfully topped up ${amount} credits`);
    } else {
      toastError(result.error || 'Failed to top up credits');
    }
    return result;
  };

  const topUpUser: User | null = user
    ? { id: user.id, name: user.name, phone_number: user.phone_number, email: user.email, credits: user.credits, created_at: user.created_at, app_version: user.app_version, device_model: user.device_model, os_version: user.os_version, last_active_at: user.last_active_at, is_test_user: user.is_test_user }
    : null;

  if (userLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-40 gap-4">
          <p className="text-white/40 text-lg">{userError || 'User not found'}</p>
          <Link
            to="/users"
            className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Users
          </Link>
        </div>
      </Layout>
    );
  }

  const statCards = [
    { label: 'Total Generations', value: stats?.totalGenerations ?? 0, icon: Layers, color: 'text-indigo-400' },
    { label: 'Completed', value: `${stats?.completedGenerations ?? 0} (${stats?.successRate ?? 0}%)`, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Failed', value: stats?.failedGenerations ?? 0, icon: XCircle, color: 'text-red-400' },
    { label: 'Credits Spent', value: stats?.creditsSpent ?? 0, icon: TrendingDown, color: 'text-orange-400' },
    { label: 'Credits Purchased', value: stats?.creditsPurchased ?? 0, icon: TrendingUp, color: 'text-emerald-400' },
    { label: 'Purchased Workflows', value: stats?.purchasedWorkflows ?? 0, icon: ShoppingCart, color: 'text-purple-400' },
    { label: 'Favorited', value: stats?.favoritedCount ?? 0, icon: Heart, color: 'text-pink-400' },
    { label: 'Avg Gen Time', value: stats?.avgGenerationTime ? `${stats.avgGenerationTime}s` : '—', icon: Clock, color: 'text-blue-400' },
  ];

  const transactionFilters = [
    { label: 'All', value: 'all' },
    { label: 'Purchase', value: 'purchase' },
    { label: 'Generation', value: 'generation' },
    { label: 'Top Up', value: 'topup' },
  ];

  const formatUSD = (n: number) => '$' + n.toFixed(2);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Back nav */}
        <Link
          to="/users"
          className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Users
        </Link>

        {/* User info card */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{user.name || 'No Name'}</h1>
              {user.is_test_user && (
                <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-1 rounded-full text-xs font-semibold">
                  <FlaskConical className="w-3.5 h-3.5" />
                  Test User
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-2">
              {user.email && (
                <span className="flex items-center gap-1.5 text-sm text-white/60">
                  <Mail className="w-4 h-4" />
                  {user.email}
                </span>
              )}
              {user.phone_number && (
                <span className="flex items-center gap-1.5 text-sm text-white/60">
                  <Phone className="w-4 h-4" />
                  {user.phone_number}
                </span>
              )}
              <span className="flex items-center gap-1.5 text-sm text-white/60">
                <Calendar className="w-4 h-4" />
                Joined {formatDate(user.created_at)}
              </span>
            </div>
            {(user.device_model || user.app_version) && (
              <div className="flex flex-wrap items-center gap-4 mt-2">
                {user.device_model && (
                  <span className="flex items-center gap-1.5 text-sm text-white/60">
                    <Smartphone className="w-4 h-4" />
                    {user.device_model}{user.os_version ? ` (${user.os_version})` : ''}
                  </span>
                )}
                {user.app_version && (
                  <span className="flex items-center gap-1.5 text-sm text-white/60">
                    <Zap className="w-4 h-4" />
                    v{user.app_version}
                  </span>
                )}
                {user.last_active_at && (
                  <span className="flex items-center gap-1.5 text-sm text-white/60">
                    <Clock className="w-4 h-4" />
                    Last active {formatDateTime(user.last_active_at)}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-4 py-2 rounded-full text-lg font-bold">
              {user.credits} credits
            </span>
            {canManage && (
              <>
                <button
                  onClick={() => toggleTestUser(!user.is_test_user)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
                    user.is_test_user
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20'
                      : 'bg-white/5 border-white/10 text-white/40 hover:text-white/60 hover:bg-white/10'
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  {user.is_test_user ? 'Unmark Test' : 'Mark Test'}
                </button>
                <button
                  onClick={() => setShowTopUp(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold shadow-lg shadow-indigo-500/20 transition-all text-sm"
                >
                  <CreditCard className="w-4 h-4" />
                  Top Up
                </button>
              </>
            )}
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading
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

        {/* Tabbed content */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b border-white/10 relative">
            {TABS.map((tab, i) => (
              <button
                key={tab}
                onClick={() => handleTabChange(i)}
                className={`relative px-6 py-4 text-sm font-medium transition-colors ${
                  activeTab === i ? 'text-white' : 'text-white/40 hover:text-white/60'
                }`}
              >
                {tab}
                {activeTab === i && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 to-purple-600"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            {activeTab === 0 && (
              <motion.div
                key="generations"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {generationsLoading && generations.length === 0 ? (
                  <div className="p-12 flex justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                  </div>
                ) : generations.length === 0 ? (
                  <div className="p-12 text-center text-white/20">No generations yet</div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/5 bg-white/5">
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">AI Model</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Time</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Error</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Output</th>
                            <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Inputs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {generations.map((gen) => (
                            <motion.tr
                              key={gen.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="hover:bg-white/5 transition-colors"
                            >
                              <td className="px-6 py-4 text-white/60 text-sm whitespace-nowrap">{formatDateTime(gen.created_at)}</td>
                              <td className="px-6 py-4 text-white text-sm">{gen.workflow_name}</td>
                              <td className="px-6 py-4 text-white/60 text-sm">{gen.ai_model_name}</td>
                              <td className="px-6 py-4">
                                <StatusBadge status={gen.status} />
                              </td>
                              <td className="px-6 py-4 text-white/40 text-sm">
                                {gen.processing_time != null ? `${gen.processing_time}s` : '—'}
                              </td>
                              <td className="px-6 py-4 text-red-400/60 text-xs max-w-[300px] whitespace-normal break-all" title={gen.error_message || undefined}>
                                {gen.error_message || '—'}
                              </td>
                              <td className="px-6 py-4">
                                <ImageReveal
                                  url={gen.output_image_url}
                                  id={`out-${gen.id}`}
                                  visible={visibleImages}
                                  setVisible={setVisibleImages}
                                  onClickImage={(url) => setLightboxUrl(url)}
                                />
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex gap-1">
                                  {Object.values(gen.input_images).length > 0
                                    ? Object.values(gen.input_images).map((url, idx) => (
                                        <ImageReveal
                                          key={idx}
                                          url={url}
                                          id={`in-${gen.id}-${idx}`}
                                          visible={visibleImages}
                                          setVisible={setVisibleImages}
                                          onClickImage={(url) => setLightboxUrl(url)}
                                        />
                                      ))
                                    : <span className="text-white/20">—</span>}
                                </div>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {hasMoreGenerations && (
                      <button
                        onClick={loadMoreGenerations}
                        disabled={generationsLoading}
                        className="text-white/40 hover:text-white hover:bg-white/5 border-t border-white/5 py-4 text-sm w-full transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {generationsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        Load More
                      </button>
                    )}
                  </>
                )}
              </motion.div>
            )}

            {activeTab === 1 && (
              <motion.div
                key="transactions"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Filter chips */}
                <div className="flex gap-2 p-4 border-b border-white/5">
                  {transactionFilters.map((f) => (
                    <button
                      key={f.value}
                      onClick={() => setTransactionFilter(f.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                        transactionFilter === f.value
                          ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                          : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {transactionsLoading ? (
                  <div className="p-12 flex justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-12 text-center text-white/20">No transactions found</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5">
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Type</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Amount</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {transactions.map((tx) => (
                          <motion.tr
                            key={tx.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="hover:bg-white/5 transition-colors"
                          >
                            <td className="px-6 py-4 text-white/60 text-sm whitespace-nowrap">{formatDateTime(tx.created_at)}</td>
                            <td className="px-6 py-4">
                              <span className="bg-white/5 border border-white/10 text-white/60 px-3 py-1 rounded-full text-xs font-semibold">
                                {tx.type}
                              </span>
                            </td>
                            <td className={`px-6 py-4 font-semibold ${tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {tx.amount >= 0 ? '+' : ''}{tx.amount}
                            </td>
                            <td className="px-6 py-4 text-white/40 text-sm">{tx.description || '—'}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 2 && (
              <motion.div
                key="workflows"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {purchasedWorkflowsLoading ? (
                  <div className="p-12 flex justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                  </div>
                ) : purchasedWorkflows.length === 0 ? (
                  <div className="p-12 text-center text-white/20">No purchased workflows</div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {purchasedWorkflows.map((wf) => (
                      <div
                        key={wf.id}
                        className="px-6 py-4 hover:bg-white/5 transition-colors flex items-center justify-between"
                      >
                        <span className="text-white font-medium">{wf.workflow_name}</span>
                        <span className="text-white/40 text-sm">{formatDate(wf.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 3 && (
              <motion.div
                key="financials"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {financialsLoading && !financials ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                ) : !financials ? (
                  <div className="text-center py-12 text-white/40">No financial data</div>
                ) : (
                  <div className="space-y-6 p-6">
                    {user.is_test_user && (
                      <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
                        <FlaskConical className="w-5 h-5 text-amber-400 shrink-0" />
                        <p className="text-sm text-amber-400">
                          <span className="font-semibold">Test User</span> — credits are free. Revenue and charged amounts shown as $0. Only API costs are tracked as loss.
                        </p>
                      </div>
                    )}
                    {/* Summary Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                      {/* Revenue card */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <DollarSign className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs text-white/40 uppercase tracking-wide">Revenue</span>
                        </div>
                        <p className="text-xl font-bold text-emerald-400">{formatUSD(financials.revenue)}</p>
                      </div>
                      {/* Cost card */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingDown className="w-4 h-4 text-red-400" />
                          <span className="text-xs text-white/40 uppercase tracking-wide">Cost</span>
                        </div>
                        <p className="text-xl font-bold text-red-400">{formatUSD(financials.cost)}</p>
                      </div>
                      {/* Profit card */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-white/40" />
                          <span className="text-xs text-white/40 uppercase tracking-wide">Profit</span>
                        </div>
                        <p className={`text-xl font-bold ${financials.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {financials.profit >= 0 ? '+' : ''}{formatUSD(financials.profit)}
                        </p>
                      </div>
                      {/* Margin card */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Percent className="w-4 h-4 text-indigo-400" />
                          <span className="text-xs text-white/40 uppercase tracking-wide">Margin</span>
                        </div>
                        <p className="text-xl font-bold text-indigo-400">{financials.margin.toFixed(1)}%</p>
                      </div>
                      {/* Purchase Revenue card */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <ShoppingCart className="w-4 h-4 text-cyan-400" />
                          <span className="text-xs text-white/40 uppercase tracking-wide">Purchase Rev</span>
                        </div>
                        <p className="text-xl font-bold text-cyan-400">{formatUSD(financials.purchaseRevenue)}</p>
                      </div>
                    </div>

                    {/* Per-Generation Cost Table */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Per-Generation Costs ({generationCosts.length})</h3>
                      {generationCosts.length === 0 ? (
                        <div className="text-center py-8 text-white/40">No generation cost data</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-white/10">
                                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase">Workflow</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase">Image Analysis</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase">Image Gen</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase">Total</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase">Charged</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase">Profit</th>
                              </tr>
                            </thead>
                            <tbody>
                              {generationCosts.map((row) => {
                                const totalCost = row.gpt_cost + row.kie_cost;
                                const profit = row.charged_usd - totalCost;
                                return (
                                  <tr key={row.generation_id} className="border-b border-white/5 hover:bg-white/5">
                                    <td className="px-4 py-3 text-sm text-white/60">{new Date(row.created_at).toLocaleDateString()}</td>
                                    <td className="px-4 py-3 text-sm text-white">{row.workflow_name || '\u2014'}</td>
                                    <td className="px-4 py-3 text-right text-sm text-blue-400" title={row.gpt_model_name || ''}>{formatUSD(row.gpt_cost)}</td>
                                    <td className="px-4 py-3 text-right text-sm text-purple-400" title={row.kie_model_name || ''}>{formatUSD(row.kie_cost)}</td>
                                    <td className="px-4 py-3 text-right text-sm text-white font-medium">{formatUSD(totalCost)}</td>
                                    <td className="px-4 py-3 text-right text-sm text-emerald-400">{formatUSD(row.charged_usd)}</td>
                                    <td className={`px-4 py-3 text-right text-sm font-medium ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                      {profit >= 0 ? '+' : ''}{formatUSD(profit)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 4 && (
              <motion.div
                key="ratings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {userRatingsLoading ? (
                  <div className="p-12 flex justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                  </div>
                ) : userRatings.length === 0 ? (
                  <div className="p-12 text-center text-white/20">No ratings yet</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5">
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Rating</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Reasons</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Comment</th>
                          <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Output</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {userRatings.map((r) => (
                          <motion.tr
                            key={r.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="hover:bg-white/5 transition-colors"
                          >
                            <td className="px-6 py-4 text-white/60 text-sm whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                            <td className="px-6 py-4 text-white text-sm">{r.workflow_name}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-1">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-4 h-4 ${i < r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-white/10'}`}
                                  />
                                ))}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-white/60 text-sm">
                              {r.reasons.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {r.reasons.map((reason, idx) => (
                                    <span key={idx} className="bg-white/5 border border-white/10 text-white/60 px-2 py-0.5 rounded-full text-xs">
                                      {reason}
                                    </span>
                                  ))}
                                </div>
                              ) : '—'}
                            </td>
                            <td className="px-6 py-4 text-white/40 text-sm max-w-[300px] whitespace-normal">{r.comment || '—'}</td>
                            <td className="px-6 py-4">
                              <ImageReveal
                                url={r.output_image_url}
                                id={`rating-${r.id}`}
                                visible={visibleImages}
                                setVisible={setVisibleImages}
                                onClickImage={(url) => setLightboxUrl(url)}
                              />
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <TopUpForm
        isOpen={showTopUp}
        user={topUpUser}
        onClose={() => setShowTopUp(false)}
        onSave={handleTopUp}
        tiers={activeTiers}
        currentExchangeRate={getCurrentRate()?.uzs_per_usd ?? null}
      />

      <ImageLightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </Layout>
  );
};

/* ─── Sub-components ─── */

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    completed: 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400',
    failed: 'bg-red-500/10 border border-red-500/20 text-red-400',
    pending: 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400',
    processing: 'bg-blue-500/10 border border-blue-500/20 text-blue-400',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status] || styles.pending}`}>
      {status}
    </span>
  );
};

const ImageReveal: React.FC<{
  url: string | null;
  id: string;
  visible: Record<string, boolean>;
  setVisible: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onClickImage?: (url: string) => void;
}> = ({ url, id, visible, setVisible, onClickImage }) => {
  if (!url) return <span className="text-white/20">—</span>;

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

export default UserDetailPage;
