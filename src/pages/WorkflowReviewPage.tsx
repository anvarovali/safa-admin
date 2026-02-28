import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  Layers,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useToast } from '../components/ToastProvider';
import { useWorkflowBatches, WorkflowBatch, WorkflowBatchItem } from '../hooks/useWorkflowBatches';
import { useWorkflows } from '../hooks/useWorkflows';

type StatusFilter = 'all' | 'processing' | 'review' | 'completed' | 'cancelled';

const statusBadge = (status: string) => {
  switch (status) {
    case 'processing':
    case 'generating':
    case 'queued':
    case 'pending':
      return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
    case 'review':
    case 'review_ready':
      return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
    case 'completed':
    case 'accepted':
      return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
    case 'cancelled':
    case 'rejected':
      return 'bg-white/5 border border-white/10 text-white/40';
    case 'failed':
      return 'bg-red-500/10 border border-red-500/20 text-red-400';
    default:
      return 'bg-white/5 border border-white/10 text-white/40';
  }
};

const WorkflowReviewPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const {
    batches,
    batchItems,
    loading,
    fetchBatchItems,
    acceptItem,
    rejectItem,
    acceptAllItems,
    regenerateItem,
  } = useWorkflowBatches();
  const { createWorkflowFromAcceptedItem } = useWorkflows();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [expandedBatches, setExpandedBatches] = useState<Set<string>>(new Set());
  const [processingItems, setProcessingItems] = useState<Set<string>>(new Set());
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [acceptingAllBatch, setAcceptingAllBatch] = useState<string | null>(null);

  // Auto-expand batches in review status and fetch their items
  useEffect(() => {
    for (const batch of batches) {
      if (batch.status === 'review' || batch.status === 'processing') {
        if (!batchItems[batch.id]) {
          fetchBatchItems(batch.id);
        }
      }
    }
  }, [batches]);

  const toggleBatch = (batchId: string) => {
    setExpandedBatches(prev => {
      const next = new Set(prev);
      if (next.has(batchId)) {
        next.delete(batchId);
      } else {
        next.add(batchId);
        if (!batchItems[batchId]) {
          fetchBatchItems(batchId);
        }
      }
      return next;
    });
  };

  const filteredBatches = batches.filter(b => filter === 'all' || b.status === filter);

  const filterChips: { label: string; value: StatusFilter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Processing', value: 'processing' },
    { label: 'Ready for Review', value: 'review' },
    { label: 'Completed', value: 'completed' },
    { label: 'Cancelled', value: 'cancelled' },
  ];

  // Stats
  const totalBatches = batches.length;
  const processingBatches = batches.filter(b => b.status === 'processing').length;
  const reviewBatches = batches.filter(b => b.status === 'review').length;
  const completedBatches = batches.filter(b => b.status === 'completed').length;

  const statCards = [
    { label: 'Total Batches', value: totalBatches, icon: Layers, color: 'text-indigo-400' },
    { label: 'Processing', value: processingBatches, icon: Loader2, color: 'text-blue-400' },
    { label: 'Ready for Review', value: reviewBatches, icon: ClipboardCheck, color: 'text-amber-400' },
    { label: 'Completed', value: completedBatches, icon: CheckCircle2, color: 'text-emerald-400' },
  ];

  const handleAccept = async (batch: WorkflowBatch, item: WorkflowBatchItem) => {
    setProcessingItems(prev => new Set(prev).add(item.id));
    try {
      await acceptItem(batch.id, item.id, createWorkflowFromAcceptedItem);
      success('Workflow created from accepted item');
    } catch (err: any) {
      toastError(err.message || 'Failed to accept item');
    } finally {
      setProcessingItems(prev => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleReject = async (batch: WorkflowBatch, item: WorkflowBatchItem) => {
    setProcessingItems(prev => new Set(prev).add(item.id));
    try {
      await rejectItem(batch.id, item.id);
      success('Item rejected');
    } catch (err: any) {
      toastError(err.message || 'Failed to reject item');
    } finally {
      setProcessingItems(prev => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleRegenerate = async (batch: WorkflowBatch, item: WorkflowBatchItem) => {
    setProcessingItems(prev => new Set(prev).add(item.id));
    try {
      await regenerateItem(batch.id, item.id);
      success('Re-generation started');
    } catch (err: any) {
      toastError(err.message || 'Failed to regenerate item');
    } finally {
      setProcessingItems(prev => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleAcceptAll = async (batch: WorkflowBatch) => {
    setAcceptingAllBatch(batch.id);
    try {
      await acceptAllItems(batch.id, createWorkflowFromAcceptedItem);
      success('All items accepted successfully');
    } catch (err: any) {
      toastError(err.message || 'Failed to accept all items');
    } finally {
      setAcceptingAllBatch(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <ClipboardCheck className="w-8 h-8 text-indigo-500" />
            Workflow Review
          </h1>
          <p className="text-white/40 mt-1">Review AI-generated workflow results and accept or reject them</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, i) => (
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

        {/* Filter chips */}
        <div className="flex gap-2 items-center flex-wrap">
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

        {/* Batch list */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-white/40">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p>Loading batches...</p>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-white/20">
            <ClipboardCheck className="w-12 h-12 opacity-20" />
            <p>No workflow batches yet. Create one from the Workflows page.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBatches.map((batch, batchIdx) => {
              const isExpanded = expandedBatches.has(batch.id);
              const items = batchItems[batch.id] || [];

              return (
                <motion.div
                  key={batch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: batchIdx * 0.05 }}
                  className="bg-white/[0.03] border border-white/10 rounded-xl overflow-hidden"
                >
                  {/* Batch header */}
                  <div
                    className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-white/[0.04] transition-colors"
                    onClick={() => toggleBatch(batch.id)}
                  >
                    <div className="flex items-center gap-4">
                      <ChevronRight
                        className={`w-5 h-5 text-white/40 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      />
                      {batch.reference_image_url && (
                        <img
                          src={batch.reference_image_url}
                          alt="Reference"
                          className="w-10 h-10 object-cover rounded-lg border border-white/10"
                        />
                      )}
                      <div>
                        <div className="font-semibold text-white">{batch.name_en}</div>
                        <div className="text-xs text-white/30">
                          {new Date(batch.created_at).toLocaleDateString('en-US', {
                            year: 'numeric', month: 'short', day: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-white/40">
                        {batch.completed_items + batch.failed_items}/{batch.total_items} items done
                      </span>
                      {batch.status === 'review' && items.some(i => i.status === 'review_ready') && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleAcceptAll(batch); }}
                          disabled={acceptingAllBatch === batch.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs font-semibold hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                        >
                          {acceptingAllBatch === batch.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          Accept All
                        </button>
                      )}
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusBadge(batch.status)}`}>
                        {batch.status === 'review' ? 'Ready for Review' : batch.status}
                      </span>
                    </div>
                  </div>

                  {/* Batch items */}
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      className="border-t border-white/5 px-6 py-4"
                    >
                      {items.length === 0 ? (
                        <div className="flex items-center justify-center py-8 text-white/20 gap-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Loading items...</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {items.map((item) => {
                            const isItemProcessing = processingItems.has(item.id);
                            const isGenerating = item.status === 'pending' || item.status === 'queued' || item.status === 'generating';

                            return (
                              <motion.div
                                key={item.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3"
                              >
                                {/* Images row */}
                                <div className="grid grid-cols-2 gap-2">
                                  {/* Before image */}
                                  <div className="space-y-1">
                                    <span className="text-[10px] text-white/30 uppercase tracking-wider">Before</span>
                                    {item.before_image_url ? (
                                      <img
                                        src={item.before_image_url}
                                        alt="Before"
                                        className="w-full aspect-square object-cover rounded-lg border border-white/10 cursor-pointer hover:border-indigo-500/50 transition-colors"
                                        onClick={() => setLightboxUrl(item.before_image_url)}
                                      />
                                    ) : (
                                      <div className="w-full aspect-square bg-white/5 rounded-lg border border-white/10 flex items-center justify-center">
                                        <Clock className="w-5 h-5 text-white/20" />
                                      </div>
                                    )}
                                  </div>

                                  {/* After image */}
                                  <div className="space-y-1">
                                    <span className="text-[10px] text-white/30 uppercase tracking-wider">After</span>
                                    {item.after_image_url ? (
                                      <img
                                        src={item.after_image_url}
                                        alt="After"
                                        className="w-full aspect-square object-cover rounded-lg border border-white/10 cursor-pointer hover:border-indigo-500/50 transition-colors"
                                        onClick={() => setLightboxUrl(item.after_image_url)}
                                      />
                                    ) : isGenerating ? (
                                      <div className="w-full aspect-square bg-white/5 rounded-lg border border-white/10 flex flex-col items-center justify-center gap-2">
                                        <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                                        <span className="text-[10px] text-white/30">Generating...</span>
                                      </div>
                                    ) : (
                                      <div className="w-full aspect-square bg-white/5 rounded-lg border border-white/10 flex items-center justify-center">
                                        <Eye className="w-5 h-5 text-white/20" />
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Info */}
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-white/60 truncate">{item.subcategory_name || 'Unknown'}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${statusBadge(item.status)}`}>
                                    {item.status.replace('_', ' ')}
                                  </span>
                                </div>

                                {/* Error message */}
                                {item.status === 'failed' && item.error_message && (
                                  <div className="flex items-start gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                                    <span className="text-xs text-red-400 line-clamp-2">{item.error_message}</span>
                                  </div>
                                )}

                                {/* Action buttons */}
                                {item.status === 'review_ready' && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleAccept(batch, item)}
                                      disabled={isItemProcessing}
                                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs font-semibold hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                                    >
                                      {isItemProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                      Accept
                                    </button>
                                    <button
                                      onClick={() => handleRegenerate(batch, item)}
                                      disabled={isItemProcessing}
                                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                    >
                                      <RefreshCw className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleReject(batch, item)}
                                      disabled={isItemProcessing}
                                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold hover:bg-red-500/20 transition-colors disabled:opacity-50"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}

                                {/* Regenerate option for failed items */}
                                {item.status === 'failed' && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleRegenerate(batch, item)}
                                      disabled={isItemProcessing}
                                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                    >
                                      {isItemProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                                      Retry
                                    </button>
                                    <button
                                      onClick={() => handleReject(batch, item)}
                                      disabled={isItemProcessing}
                                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold hover:bg-red-500/20 transition-colors disabled:opacity-50"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLightboxUrl(null)}
          >
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={lightboxUrl}
              className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute top-6 right-6 text-white/60 hover:text-white transition-colors"
            >
              <X className="w-8 h-8" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default WorkflowReviewPage;
