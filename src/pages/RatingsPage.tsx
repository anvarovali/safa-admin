import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageSquare,
  Search,
  Star,
  ThumbsDown,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useRatings } from '../hooks/useRatings';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatDateTime = (date: string) =>
  `${formatDate(date)} ${new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

const RatingsPage: React.FC = () => {
  const {
    summary,
    summaryLoading,
    ratings,
    ratingsLoading,
    workflowAverages,
    workflowAveragesLoading,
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
  } = useRatings();

  const [visibleImages, setVisibleImages] = useState<Record<string, boolean>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filterChips: { label: string; value: 'all' | 'low' | 'high' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Low (1-2)', value: 'low' },
    { label: 'High (4-5)', value: 'high' },
  ];

  const ratingColor = (rating: number) => {
    if (rating >= 4) return 'text-emerald-400';
    if (rating >= 3) return 'text-amber-400';
    return 'text-red-400';
  };

  const avgRatingBadge = (avg: number) => {
    if (avg >= 4) return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
    if (avg >= 3) return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
    return 'bg-red-500/10 border border-red-500/20 text-red-400';
  };

  const distributionBarColor = (star: number) => {
    if (star === 5) return 'bg-emerald-500';
    if (star === 4) return 'bg-emerald-400';
    if (star === 3) return 'bg-amber-400';
    if (star === 2) return 'bg-orange-400';
    return 'bg-red-500';
  };

  type RatingSortField = 'created_at' | 'rating';

  const SortIcon = ({ field }: { field: RatingSortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return sortDirection === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const statCards = [
    { label: 'Total Ratings', value: summary?.totalRatings ?? 0, icon: Star, color: 'text-indigo-400' },
    { label: 'Average Rating', value: summary ? `${summary.averageRating}/5` : '0/5', icon: Star, color: 'text-amber-400' },
    { label: 'Low Ratings (1-2)', value: summary?.lowRatingCount ?? 0, icon: ThumbsDown, color: 'text-red-400' },
    { label: 'With Comments', value: summary?.withCommentCount ?? 0, icon: MessageSquare, color: 'text-purple-400' },
  ];

  const maxDistributionCount = summary
    ? Math.max(...Object.values(summary.ratingDistribution), 1)
    : 1;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Star className="w-8 h-8 text-indigo-500" />
            Ratings
          </h1>
          <p className="text-white/40 mt-1">User feedback on AI generations</p>
        </div>

        {/* Summary stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryLoading
            ? Array.from({ length: 4 }).map((_, i) => (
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

        {/* Rating Distribution */}
        {!summaryLoading && summary && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 border border-white/10 rounded-xl p-6"
          >
            <h3 className="text-sm font-bold text-white/40 uppercase tracking-wider mb-4">Rating Distribution</h3>
            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.ratingDistribution[star] || 0;
                const pct = maxDistributionCount > 0 ? (count / maxDistributionCount) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="text-sm text-white/60 w-6 text-right">{star}</span>
                    <Star className="w-3.5 h-3.5 text-amber-400" />
                    <div className="flex-1 bg-white/5 rounded-full h-3 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, delay: (5 - star) * 0.1 }}
                        className={`h-full rounded-full ${distributionBarColor(star)}`}
                      />
                    </div>
                    <span className="text-sm text-white/40 w-10 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Workflow Quality */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Workflow Quality</h2>
            <p className="text-white/40 text-sm mt-1">Average rating per workflow</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            {workflowAveragesLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : workflowAverages.length === 0 ? (
              <div className="p-12 text-center text-white/20">No workflow ratings yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Workflow</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Avg Rating</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Total Ratings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {workflowAverages.map((wf, i) => (
                      <motion.tr
                        key={wf.workflow_id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className="hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4 text-white font-medium text-sm">{wf.workflow_name}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${avgRatingBadge(wf.avg_rating)}`}>
                            {wf.avg_rating}/5
                          </span>
                        </td>
                        <td className="px-6 py-4 text-white/60 text-sm">{wf.rating_count}</td>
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
              placeholder="Search by user, workflow, or comment..."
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

        {/* Main ratings table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {ratingsLoading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading ratings...</p>
            </div>
          ) : ratings.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No ratings found.</p>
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
                        onClick={() => handleSort('rating')}
                      >
                        <div className="flex items-center gap-1.5">
                          Rating
                          <SortIcon field="rating" />
                        </div>
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Reasons</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Comment</th>
                      <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence mode="popLayout">
                      {ratings.map((row) => (
                        <motion.tr
                          key={row.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className={`hover:bg-white/5 transition-colors ${
                            row.rating <= 2 ? 'border-l-2 border-l-red-500/50' : ''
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
                          <td className="px-6 py-4 text-white/60 text-sm">{row.workflow_name}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < row.rating ? 'text-amber-400 fill-amber-400' : 'text-white/10'
                                  }`}
                                />
                              ))}
                              <span className={`ml-1 text-sm font-semibold ${ratingColor(row.rating)}`}>
                                {row.rating}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {row.reasons.length > 0
                                ? row.reasons.map((reason, idx) => (
                                    <span
                                      key={idx}
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                        row.rating <= 2
                                          ? 'bg-red-500/10 border border-red-500/20 text-red-400'
                                          : 'bg-white/5 border border-white/10 text-white/60'
                                      }`}
                                    >
                                      {reason}
                                    </span>
                                  ))
                                : <span className="text-white/20 text-sm">--</span>}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-white/40 text-sm max-w-[200px]">
                            {row.comment ? (
                              <span className="line-clamp-2" title={row.comment}>
                                {row.comment}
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

export default RatingsPage;
