import { motion } from 'framer-motion';
import {
  Award,
  Download,
  FlaskConical,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import {
  ABTimeRange,
  Q1_LABELS,
  Q2_LABELS,
  Q3_LABELS,
  SurveyDistribution,
  useABTest,
} from '../hooks/useABTest';
import { CHART_COLORS } from './MarketingOverviewPage';

const formatNumber = (n: number) => n.toLocaleString('en-US');
const formatUZS = (n: number) => `${n.toLocaleString('en-US')} UZS`;

const timeRangeOptions: { label: string; value: ABTimeRange }[] = [
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: '90 Days', value: '90d' },
  { label: 'All Time', value: 'all' },
];

const VARIANT_STYLES: Record<string, { border: string; text: string; label: string }> = {
  A: { border: 'border-l-blue-500', text: 'text-blue-400', label: 'Variant A' },
  B: { border: 'border-l-purple-500', text: 'text-purple-400', label: 'Variant B' },
  none: { border: 'border-l-white/20', text: 'text-white/40', label: 'No Variant' },
};

const ABTestingPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<ABTimeRange>('30d');
  const { data, loading, error, exportCSV, refresh } = useABTest(timeRange);
  const [showAllQ4, setShowAllQ4] = useState(false);

  const hasData = data && data.variants.length > 0;
  const sig = data?.significance;

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FlaskConical className="w-8 h-8 text-indigo-500" />
              A/B Testing
            </h1>
            <p className="text-white/40 mt-1">Variant comparison and survey analysis</p>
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
            <FlaskConical className="w-8 h-8 text-indigo-500" />
            A/B Testing
          </h1>
          <p className="text-white/40 mt-1">Variant comparison and survey analysis</p>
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
            {/* Variant card skeletons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-6 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-24 mb-4" />
                  <div className="space-y-3">
                    <div className="h-4 bg-white/5 rounded w-32" />
                    <div className="h-4 bg-white/5 rounded w-20" />
                    <div className="h-4 bg-white/5 rounded w-28" />
                  </div>
                </div>
              ))}
            </div>
            {/* Survey skeleton */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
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
            <FlaskConical className="w-16 h-16 mb-4" />
            <p className="text-lg font-medium">No A/B test data yet</p>
            <p className="text-sm text-white/10 mt-1">
              Attribution logs with variant data will appear here once the Telegram bot starts tracking.
            </p>
          </motion.div>
        )}

        {/* Data sections */}
        {!loading && hasData && data && (
          <>
            {/* Variant Comparison Cards */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider">
                Variant Comparison
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.variants.map((v, i) => {
                  const style = VARIANT_STYLES[v.variant] || VARIANT_STYLES.none;
                  const isWinner = sig?.winner === v.variant;
                  return (
                    <motion.div
                      key={v.variant}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`bg-white/5 border border-white/10 rounded-xl p-5 border-l-4 ${style.border} ${
                        isWinner ? 'ring-1 ring-emerald-500/30' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <span className={`text-sm font-bold ${style.text}`}>{style.label}</span>
                        {isWinner && sig && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <Award className="w-3 h-3" />
                            Winner {sig.liftDisplay}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-white/40">Visitors</p>
                          <p className="text-lg font-bold text-white">
                            {v.visitors > 0 ? formatNumber(v.visitors) : '--'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Submitted</p>
                          <p className="text-lg font-bold text-white">
                            {v.visitors > 0 ? formatNumber(v.submitted) : '--'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Approved</p>
                          <p className="text-lg font-bold text-emerald-400">
                            {v.visitors > 0 ? formatNumber(v.approved) : '--'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Conv. Rate</p>
                          <p className="text-lg font-bold text-indigo-400">
                            {v.visitors > 0 ? `${v.conversionRate.toFixed(1)}%` : '--'}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-xs text-white/40">Revenue</p>
                          <p className="text-lg font-bold text-emerald-400">
                            {v.visitors > 0 ? formatUZS(v.revenue) : '--'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Significance Badge */}
              {sig && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3"
                >
                  <span
                    className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                      sig.isSignificant
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        : 'bg-white/5 border border-white/10 text-white/40'
                    }`}
                  >
                    {sig.isSignificant
                      ? `${sig.confidence} confident`
                      : 'Not yet significant'}
                  </span>
                  <span className="text-xs text-white/30">
                    z = {sig.zScore.toFixed(3)}, p = {sig.pValue.toFixed(4)}
                  </span>
                </motion.div>
              )}
            </div>

            {/* Survey Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">Survey Analysis</h2>
                  <p className="text-white/40 text-sm mt-1">Responses from Variant B visitors</p>
                </div>
                <button
                  onClick={exportCSV}
                  disabled={data.survey.totalResponses === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>

              {/* Response Rate Card */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 border border-white/10 rounded-xl p-5 max-w-xs"
              >
                <div className="flex items-center gap-2 mb-2">
                  <FlaskConical className="w-4 h-4 text-purple-400" />
                  <span className="text-xs text-white/40 font-medium">Response Rate</span>
                </div>
                <p className="text-2xl font-bold text-purple-400">
                  {data.survey.variantBVisitors > 0
                    ? `${data.survey.responseRate.toFixed(1)}%`
                    : '--'}
                </p>
                <p className="text-xs text-white/30 mt-1">
                  {data.survey.totalResponses} responses / {data.survey.variantBVisitors} visitors
                </p>
              </motion.div>

              {/* No survey data state */}
              {data.survey.totalResponses === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center text-white/20"
                >
                  <FlaskConical className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No survey responses yet for Variant B visitors.</p>
                </motion.div>
              ) : (
                <>
                  {/* Q1, Q2, Q3 Bar Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <SurveyBarChart
                      title="Q1: Clothing Type"
                      data={data.survey.q1}
                      labelMap={Q1_LABELS}
                    />
                    <SurveyBarChart
                      title="Q2: Photo Method"
                      data={data.survey.q2}
                      labelMap={Q2_LABELS}
                    />
                    <SurveyBarChart
                      title="Q3: Pain Point"
                      data={data.survey.q3}
                      labelMap={Q3_LABELS}
                    />
                  </div>

                  {/* Q4 Table */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
                  >
                    <div className="px-6 py-4 border-b border-white/5">
                      <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider">
                        Q4: Sales Channels (Free Text)
                      </h3>
                    </div>
                    {data.survey.q4.length === 0 ? (
                      <div className="p-8 text-center text-white/20 text-sm">No Q4 responses</div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/5 bg-white/5">
                                <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Answer</th>
                                <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider w-24">Count</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {(showAllQ4 ? data.survey.q4 : data.survey.q4.slice(0, 10)).map((entry, i) => (
                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                  <td className="px-6 py-3 text-white text-sm">{entry.answer}</td>
                                  <td className="px-6 py-3 text-white/60 text-sm font-mono">{entry.count}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {data.survey.q4.length > 10 && (
                          <div className="px-6 py-3 border-t border-white/5">
                            <button
                              onClick={() => setShowAllQ4(!showAllQ4)}
                              className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                            >
                              {showAllQ4
                                ? 'Show less'
                                : `Show all (${data.survey.q4.length})`}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>

                  {/* Cross-Correlation Table */}
                  <CrossCorrelationTable survey={data.survey} />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

// --- Sub-components ---

const SurveyBarChart: React.FC<{
  title: string;
  data: SurveyDistribution[];
  labelMap: Record<string, string>;
}> = ({ title, data }) => {
  const chartData = data.map((d) => ({
    name: d.label,
    count: d.count,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-2xl p-6"
    >
      <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">
        {title}
      </h3>
      {chartData.every((d) => d.count === 0) ? (
        <div className="h-[200px] flex items-center justify-center text-white/20 text-sm">
          No responses
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              stroke={CHART_COLORS.axis}
              tick={{ fill: CHART_COLORS.tickText, fontSize: 10 }}
              interval={0}
              angle={-20}
              textAnchor="end"
              height={50}
            />
            <YAxis
              stroke={CHART_COLORS.axis}
              tick={{ fill: CHART_COLORS.tickText, fontSize: 11 }}
              allowDecimals={false}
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
            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Responses" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </motion.div>
  );
};

const CrossCorrelationTable: React.FC<{
  survey: {
    q1: SurveyDistribution[];
    q2: SurveyDistribution[];
    q3: SurveyDistribution[];
  };
}> = ({ survey }) => {
  // Combine all Q1-Q3 distributions into a single list for the correlation table
  const rows: { question: string; answer: string; respondents: number; converted: number; convRate: number }[] = [];

  const addRows = (question: string, distributions: SurveyDistribution[]) => {
    for (const d of distributions) {
      if (d.respondents === 0) continue;
      rows.push({
        question,
        answer: d.label,
        respondents: d.respondents,
        converted: d.converted,
        convRate: d.conversionRate,
      });
    }
  };

  addRows('Q1: Clothing Type', survey.q1);
  addRows('Q2: Photo Method', survey.q2);
  addRows('Q3: Pain Point', survey.q3);

  if (rows.length === 0) return null;

  const rateColor = (rate: number) => {
    if (rate >= 30) return 'text-emerald-400';
    if (rate >= 15) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-white/5">
        <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider">
          Cross-Correlation: Survey Answer vs Conversion
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/5 bg-white/5">
              <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Question</th>
              <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Answer</th>
              <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Respondents</th>
              <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Converted</th>
              <th className="px-6 py-3 text-xs font-bold text-white/40 uppercase tracking-wider">Conv. Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((row, i) => (
              <tr key={i} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-3 text-white/60 text-sm">{row.question}</td>
                <td className="px-6 py-3 text-white font-medium text-sm">{row.answer}</td>
                <td className="px-6 py-3 text-white/60 text-sm">{row.respondents}</td>
                <td className="px-6 py-3 text-white/60 text-sm">{row.converted}</td>
                <td className={`px-6 py-3 text-sm font-semibold ${rateColor(row.convRate)}`}>
                  {row.convRate.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

export default ABTestingPage;
