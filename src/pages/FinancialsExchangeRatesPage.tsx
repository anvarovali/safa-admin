import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Loader2,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useExchangeRates } from '../hooks/useExchangeRates';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const formatRate = (rate: number) =>
  rate.toLocaleString('en-US', { maximumFractionDigits: 0 });

const getTodayString = () => new Date().toISOString().split('T')[0];

const FinancialsExchangeRatesPage: React.FC = () => {
  const { rates, loading } = useExchangeRates();
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(0);

  const today = getTodayString();
  const totalPages = Math.ceil(rates.length / pageSize);
  const displayedRates = rates.slice(page * pageSize, (page + 1) * pageSize);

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
              <Calendar className="w-7 h-7 text-indigo-500" />
              Exchange Rates
            </h1>
            <p className="text-white/40 text-sm mt-0.5">{rates.length} rates total</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-end">
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/40">Per page:</span>
            {[20, 30, 50].map((size) => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPage(0); }}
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
              <p>Loading exchange rates...</p>
            </div>
          ) : rates.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No exchange rates yet.</p>
            </div>
          ) : (
            <>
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
                      <motion.tr
                        key={rate.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={`hover:bg-white/5 transition-colors ${
                          rate.rate_date === today ? 'border-l-2 border-l-indigo-500 bg-indigo-500/5' : ''
                        }`}
                      >
                        <td className="px-6 py-4 text-white/60 text-sm">
                          {formatDate(rate.rate_date)}
                          {rate.rate_date === today && (
                            <span className="ml-2 text-[10px] font-bold uppercase text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">Today</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white font-mono text-sm">{formatRate(rate.uzs_per_usd)}</td>
                        <td className="px-6 py-4 text-white/40 text-sm">{rate.admin_name || '--'}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-white/40 text-sm">
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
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

export default FinancialsExchangeRatesPage;
