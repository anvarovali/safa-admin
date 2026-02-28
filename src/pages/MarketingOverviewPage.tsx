import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Loader2,
  Megaphone,
  Percent,
  RefreshCw,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import {
  MarketingTimeRange,
  useMarketing,
} from '../hooks/useMarketing';

export const CHART_COLORS = {
  visitors: '#3b82f6',
  conversions: '#10b981',
  grid: 'rgba(255,255,255,0.05)',
  axis: 'rgba(255,255,255,0.2)',
  tickText: 'rgba(255,255,255,0.4)',
};

const formatNumber = (n: number) => n.toLocaleString('en-US');

const formatUZS = (n: number) => `${n.toLocaleString('en-US')} UZS`;

const timeRangeOptions: { label: string; value: MarketingTimeRange }[] = [
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: '90 Days', value: '90d' },
  { label: 'All Time', value: 'all' },
];

const FUNNEL_COLORS = ['bg-blue-500', 'bg-indigo-500', 'bg-emerald-500'];
const FUNNEL_TEXT_COLORS = ['text-blue-400', 'text-indigo-400', 'text-emerald-400'];

const MarketingOverviewPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<MarketingTimeRange>('30d');
  const { kpis, funnel, dailyTrend, variants, topAds, loading, error, refresh } =
    useMarketing(timeRange);

  const kpiCards = kpis
    ? [
        { label: 'Total Visitors', value: formatNumber(kpis.totalVisitors), icon: Eye, color: 'text-blue-400' },
        { label: 'Conversions', value: formatNumber(kpis.totalApproved), icon: CheckCircle2, color: 'text-emerald-400' },
        { label: 'Conv. Rate', value: `${kpis.conversionRate.toFixed(1)}%`, icon: Percent, color: 'text-indigo-400' },
        { label: 'Revenue', value: formatUZS(kpis.revenue), icon: DollarSign, color: 'text-emerald-400' },
        { label: 'Pending', value: formatNumber(kpis.totalPending), icon: Clock, color: 'text-amber-400' },
      ]
    : [];

  // Determine which variant is "better" by conversion rate
  const variantA = variants.find((v) => v.variant === 'A');
  const variantB = variants.find((v) => v.variant === 'B');
  const betterVariant =
    variantA && variantB
      ? variantA.conversionRate >= variantB.conversionRate
        ? 'A'
        : 'B'
      : null;

  // Rank colors for top ads
  const rankColors = ['text-amber-400', 'text-gray-300', 'text-amber-600'];

  // Check if we have data at all
  const hasData = kpis && kpis.totalVisitors > 0;

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Megaphone className="w-8 h-8 text-indigo-500" />
              Marketing Overview
            </h1>
            <p className="text-white/40 mt-1">Attribution and conversion analytics</p>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 px-6 py-4 bg-red-500/10 border border-red-500/20 rounded-xl"
          >
            <span className="text-red-400 text-sm flex-1">{error}</span>
            <button
              onClick={refresh}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-xl text-sm font-medium transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </motion.div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Megaphone className="w-8 h-8 text-indigo-500" />
            Marketing Overview
          </h1>
          <p className="text-white/40 mt-1">Attribution and conversion analytics</p>
        </div>

        {/* Date Range Pills */}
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

        {/* Loading State */}
        {loading && (
          <>
            {/* KPI Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-24 mb-3" />
                  <div className="h-6 bg-white/5 rounded w-16" />
                </div>
              ))}
            </div>
            {/* Funnel Skeleton */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            </div>
            {/* Chart Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-center h-80">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-center h-80">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            </div>
          </>
        )}

        {/* Empty State */}
        {!loading && !hasData && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-white/20"
          >
            <Megaphone className="w-16 h-16 mb-4" />
            <p className="text-lg font-medium">No marketing data yet</p>
            <p className="text-sm text-white/10 mt-1">Attribution logs will appear here once the Telegram bot starts tracking visitors.</p>
          </motion.div>
        )}

        {/* Data Sections */}
        {!loading && hasData && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {kpiCards.map((card, i) => (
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

            {/* Funnel Visualization */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-6"
            >
              <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-6">
                Conversion Funnel
              </h3>
              <div className="flex items-end justify-center gap-3 h-48">
                {funnel.map((step, i) => {
                  const maxCount = funnel[0]?.count || 1;
                  const heightPct = maxCount > 0 ? (step.count / maxCount) * 100 : 0;
                  const minHeight = step.count > 0 ? 10 : 2;
                  return (
                    <React.Fragment key={step.label}>
                      {i > 0 && (
                        <div className="flex items-center mb-12">
                          <ArrowRight className="w-5 h-5 text-white/20" />
                        </div>
                      )}
                      <div className="flex flex-col items-center gap-2 flex-1 max-w-[160px]">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(heightPct, minHeight)}%` }}
                          transition={{ duration: 0.6, delay: i * 0.15 }}
                          className={`w-full rounded-t-lg ${FUNNEL_COLORS[i]} min-h-[8px]`}
                        />
                        <div className="text-center">
                          <p className={`text-sm font-semibold ${FUNNEL_TEXT_COLORS[i]}`}>
                            {step.label}
                          </p>
                          <p className="text-lg font-bold text-white">{formatNumber(step.count)}</p>
                          <p className="text-xs text-white/40">{step.percentage.toFixed(1)}%</p>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </motion.div>

            {/* Chart + A/B Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Line Chart */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6"
              >
                <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">
                  Daily Trends
                </h3>
                {dailyTrend.length === 0 ? (
                  <div className="h-[280px] flex items-center justify-center text-white/20 text-sm">
                    No trend data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={dailyTrend}>
                      <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        stroke={CHART_COLORS.axis}
                        tick={{ fill: CHART_COLORS.tickText, fontSize: 11 }}
                        tickFormatter={(v: string) => {
                          const d = new Date(v);
                          return `${d.getMonth() + 1}/${d.getDate()}`;
                        }}
                      />
                      <YAxis
                        yAxisId="visitors"
                        stroke={CHART_COLORS.axis}
                        tick={{ fill: CHART_COLORS.tickText, fontSize: 11 }}
                      />
                      <YAxis
                        yAxisId="conversions"
                        orientation="right"
                        stroke={CHART_COLORS.axis}
                        tick={{ fill: CHART_COLORS.tickText, fontSize: 11 }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                        labelStyle={{ color: 'rgba(255,255,255,0.6)' }}
                      />
                      <Line
                        yAxisId="visitors"
                        type="monotone"
                        dataKey="visitors"
                        stroke={CHART_COLORS.visitors}
                        strokeWidth={2}
                        dot={false}
                        name="Visitors"
                      />
                      <Line
                        yAxisId="conversions"
                        type="monotone"
                        dataKey="conversions"
                        stroke={CHART_COLORS.conversions}
                        strokeWidth={2}
                        dot={false}
                        name="Conversions"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </motion.div>

              {/* A/B Variant Cards */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-4"
              >
                <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider">
                  A/B Comparison
                </h3>
                {/* Variant A */}
                {variantA && (
                  <div
                    className={`bg-white/5 border border-white/10 rounded-2xl p-4 border-l-4 border-l-blue-500 ${
                      betterVariant === 'A' ? 'ring-1 ring-emerald-500/30' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-blue-400">Variant A</span>
                      {betterVariant === 'A' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Better
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-xs text-white/40">Visitors</p>
                        <p className="text-sm font-bold text-white">{formatNumber(variantA.visitors)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/40">Conv.</p>
                        <p className="text-sm font-bold text-white">{formatNumber(variantA.conversions)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/40">Rate</p>
                        <p className="text-sm font-bold text-emerald-400">{variantA.conversionRate.toFixed(1)}%</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Variant B */}
                {variantB && (
                  <div
                    className={`bg-white/5 border border-white/10 rounded-2xl p-4 border-l-4 border-l-purple-500 ${
                      betterVariant === 'B' ? 'ring-1 ring-emerald-500/30' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-purple-400">Variant B</span>
                      {betterVariant === 'B' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Better
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-xs text-white/40">Visitors</p>
                        <p className="text-sm font-bold text-white">{formatNumber(variantB.visitors)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/40">Conv.</p>
                        <p className="text-sm font-bold text-white">{formatNumber(variantB.conversions)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/40">Rate</p>
                        <p className="text-sm font-bold text-emerald-400">{variantB.conversionRate.toFixed(1)}%</p>
                      </div>
                    </div>
                  </div>
                )}

                {!variantA && !variantB && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center text-white/20 text-sm">
                    No A/B variant data
                  </div>
                )}
              </motion.div>
            </div>

            {/* Top 3 Ads Mini-Table */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/5">
                <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider">
                  Top Performing Ads
                </h3>
              </div>
              {topAds.length === 0 ? (
                <div className="p-12 text-center text-white/20 text-sm">
                  No ad performance data
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5">
                        <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider w-12">#</th>
                        <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Ad (utm_content)</th>
                        <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Visitors</th>
                        <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Conversions</th>
                        <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Conv. Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {topAds.map((ad, i) => (
                        <tr
                          key={ad.utmContent}
                          className={`hover:bg-white/5 transition-colors ${
                            i === 0
                              ? 'border-l-4 border-l-amber-400'
                              : i === 1
                                ? 'border-l-4 border-l-gray-300'
                                : 'border-l-4 border-l-amber-600'
                          }`}
                        >
                          <td className={`px-6 py-4 text-sm font-bold ${rankColors[i]}`}>{i + 1}</td>
                          <td className="px-6 py-4 text-white font-medium text-sm">{ad.utmContent}</td>
                          <td className="px-6 py-4 text-white/60 text-sm">{formatNumber(ad.visitors)}</td>
                          <td className="px-6 py-4 text-white/60 text-sm">{formatNumber(ad.conversions)}</td>
                          <td className="px-6 py-4 text-emerald-400 text-sm font-semibold">{ad.conversionRate.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="px-6 py-3 border-t border-white/5">
                <Link
                  to="/marketing/campaigns"
                  className="inline-flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  View all campaigns <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default MarketingOverviewPage;
