import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  MapPin,
  Monitor,
  RefreshCw,
  Search,
  Target,
  TrendingUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import {
  CampaignRow,
  CampaignTimeRange,
  useCampaigns,
  ViewMode,
} from '../hooks/useCampaigns';

const formatNumber = (n: number) => n.toLocaleString('en-US');
const formatUZS = (n: number) => `${n.toLocaleString('en-US')} UZS`;

const timeRangeOptions: { label: string; value: CampaignTimeRange }[] = [
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: '90 Days', value: '90d' },
  { label: 'All Time', value: 'all' },
];

const viewModeOptions: { label: string; value: ViewMode }[] = [
  { label: 'By Ad', value: 'ad' },
  { label: 'By Campaign', value: 'campaign' },
];

type SortField = keyof CampaignRow;

const CampaignPerformancePage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<CampaignTimeRange>('30d');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const {
    rows,
    loading,
    error,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    sortField,
    sortDirection,
    handleSort,
    getDetail,
    exportCSV,
    refresh,
  } = useCampaigns(timeRange);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return sortDirection === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const getBorderColor = (convRate: number) => {
    if (convRate >= 10) return 'border-l-emerald-500';
    if (convRate < 2) return 'border-l-red-500';
    return 'border-l-transparent';
  };

  const toggleExpand = (key: string) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="space-y-8">
          <div className="flex items-center gap-4">
            <Link
              to="/marketing"
              className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <Target className="w-7 h-7 text-purple-500" />
                Campaign Performance
              </h1>
              <p className="text-white/40 text-sm mt-0.5">Per-ad and per-campaign metrics</p>
            </div>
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
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            to="/marketing"
            className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Target className="w-7 h-7 text-purple-500" />
              Campaign Performance
            </h1>
            <p className="text-white/40 text-sm mt-0.5">
              {rows.length} {viewMode === 'ad' ? 'ads' : 'campaigns'} found
            </p>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Time Range Pills */}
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

            {/* Separator */}
            <div className="w-px h-6 bg-white/10 mx-1" />

            {/* View Mode Toggle */}
            {viewModeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { setViewMode(opt.value); setExpandedKey(null); }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  viewMode === opt.value
                    ? 'bg-purple-500/10 border border-purple-500/20 text-purple-400'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex gap-3 items-center w-full lg:w-auto">
            {/* CSV Export */}
            <button
              onClick={exportCSV}
              disabled={rows.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-sm font-medium hover:bg-emerald-500/20 transition-all disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>

            {/* Search */}
            <div className="relative group flex-1 lg:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
              <input
                type="text"
                placeholder={`Search ${viewMode === 'ad' ? 'ads' : 'campaigns'}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading campaign data...</p>
            </div>
          ) : rows.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-24 text-white/20"
            >
              <Target className="w-16 h-16 mb-4" />
              <p className="text-lg font-medium">No campaign data found</p>
              <p className="text-sm text-white/10 mt-1">
                {searchTerm
                  ? 'Try adjusting your search term or time range.'
                  : 'Attribution logs will appear here once campaigns start tracking visitors.'}
              </p>
            </motion.div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider w-8" />
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('key')}
                    >
                      <div className="flex items-center gap-1.5">
                        {viewMode === 'ad' ? 'Ad' : 'Campaign'}
                        <SortIcon field="key" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('source')}
                    >
                      <div className="flex items-center gap-1.5">
                        Source
                        <SortIcon field="source" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('medium')}
                    >
                      <div className="flex items-center gap-1.5">
                        Medium
                        <SortIcon field="medium" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('visitors')}
                    >
                      <div className="flex items-center gap-1.5">
                        Visitors
                        <SortIcon field="visitors" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('submitted')}
                    >
                      <div className="flex items-center gap-1.5">
                        Submitted
                        <SortIcon field="submitted" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('approved')}
                    >
                      <div className="flex items-center gap-1.5">
                        Approved
                        <SortIcon field="approved" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('conversionRate')}
                    >
                      <div className="flex items-center gap-1.5">
                        Conv. Rate
                        <SortIcon field="conversionRate" />
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none"
                      onClick={() => handleSort('revenue')}
                    >
                      <div className="flex items-center gap-1.5">
                        Revenue
                        <SortIcon field="revenue" />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {rows.map((row) => (
                      <React.Fragment key={row.key}>
                        <motion.tr
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => toggleExpand(row.key)}
                          className={`hover:bg-white/5 transition-colors cursor-pointer border-l-4 ${getBorderColor(row.conversionRate)}`}
                        >
                          <td className="px-3 py-4 text-center">
                            {expandedKey === row.key
                              ? <ChevronUp className="w-4 h-4 text-white/40" />
                              : <ChevronDown className="w-4 h-4 text-white/20" />}
                          </td>
                          <td className="px-6 py-4 text-white font-medium text-sm max-w-[200px] truncate" title={row.key}>
                            {row.key}
                          </td>
                          <td className="px-6 py-4 text-white/60 text-sm">{row.source}</td>
                          <td className="px-6 py-4 text-white/60 text-sm">{row.medium}</td>
                          <td className="px-6 py-4 text-white/60 text-sm">{formatNumber(row.visitors)}</td>
                          <td className="px-6 py-4 text-white/60 text-sm">{formatNumber(row.submitted)}</td>
                          <td className="px-6 py-4 text-emerald-400 text-sm font-medium">{formatNumber(row.approved)}</td>
                          <td className={`px-6 py-4 text-sm font-semibold ${
                            row.conversionRate >= 10 ? 'text-emerald-400' : row.conversionRate < 2 ? 'text-red-400' : 'text-white/60'
                          }`}>
                            {row.conversionRate.toFixed(1)}%
                          </td>
                          <td className="px-6 py-4 text-emerald-400 text-sm font-medium whitespace-nowrap">
                            {formatUZS(row.revenue)}
                          </td>
                        </motion.tr>

                        {/* Expanded Detail Panel */}
                        {expandedKey === row.key && (
                          <motion.tr
                            key={`detail-${row.key}`}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                          >
                            <td colSpan={9} className="p-0">
                              <DetailPanel rowKey={row.key} getDetail={getDetail} />
                            </td>
                          </motion.tr>
                        )}
                      </React.Fragment>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

/* --- Detail Panel Sub-component --- */

interface DetailPanelProps {
  rowKey: string;
  getDetail: (key: string) => {
    cityBreakdown: { city: string; count: number; percentage: number }[];
    deviceBreakdown: { device: string; count: number; percentage: number }[];
    dailyTimeline: { date: string; visitors: number; conversions: number }[];
  };
}

const DetailPanel: React.FC<DetailPanelProps> = ({ rowKey, getDetail }) => {
  const detail = getDetail(rowKey);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="px-6 py-5 bg-white/[0.02] border-t border-white/5"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* City Breakdown */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-blue-400" />
            <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">City Breakdown</h4>
          </div>
          {detail.cityBreakdown.length === 0 ? (
            <p className="text-white/20 text-sm">No city data</p>
          ) : (
            <div className="space-y-2">
              {detail.cityBreakdown.slice(0, 8).map((c) => (
                <div key={c.city} className="flex items-center justify-between">
                  <span className="text-sm text-white/60 truncate flex-1 mr-2">{c.city}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${c.percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-white/40 w-8 text-right">{c.count}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Device Breakdown */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Monitor className="w-4 h-4 text-purple-400" />
            <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">Device Breakdown</h4>
          </div>
          {detail.deviceBreakdown.length === 0 ? (
            <p className="text-white/20 text-sm">No device data</p>
          ) : (
            <div className="space-y-2">
              {detail.deviceBreakdown.map((d) => (
                <div key={d.device} className="flex items-center justify-between">
                  <span className="text-sm text-white/60 truncate flex-1 mr-2">{d.device}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-purple-500"
                        style={{ width: `${d.percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-white/40 w-8 text-right">{d.count}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily Timeline */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">Daily Timeline</h4>
          </div>
          {detail.dailyTimeline.length === 0 ? (
            <p className="text-white/20 text-sm">No timeline data</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {detail.dailyTimeline.map((d) => (
                <div key={d.date} className="flex items-center justify-between text-sm">
                  <span className="text-white/40 text-xs">{d.date}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-white/60">{d.visitors} <span className="text-white/20">vis</span></span>
                    <span className="text-emerald-400">{d.conversions} <span className="text-emerald-400/40">conv</span></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default CampaignPerformancePage;
