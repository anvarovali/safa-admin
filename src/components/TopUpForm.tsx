import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle, CreditCard, Loader2, X } from 'lucide-react';
import React, { useState } from 'react';
import { CreditTier } from '../hooks/useCreditTiers';
import { User } from '../hooks/useUsers';

interface TopUpFormProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onSave: (userId: string, amount: number, description: string, metadata?: Record<string, any>) => Promise<any>;
  tiers: CreditTier[];
  currentExchangeRate: number | null;
}

const TopUpForm: React.FC<TopUpFormProps> = ({ isOpen, user, onClose, onSave, tiers, currentExchangeRate }) => {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [creditType, setCreditType] = useState<'paid' | 'gift'>('paid');
  const [reason, setReason] = useState('');
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTier = tiers.find((t) => t.id === selectedTierId) || null;

  const handleClose = () => {
    setAmount('');
    setDescription('');
    setCreditType('paid');
    setReason('');
    setSelectedTierId('');
    setError(null);
    setLoading(false);
    onClose();
  };

  const handleTierSelect = (tierId: string) => {
    setSelectedTierId(tierId);
    const tier = tiers.find((t) => t.id === tierId);
    if (tier) {
      setAmount(String(tier.credit_amount));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);

    let metadata: Record<string, any>;

    if (creditType === 'paid') {
      if (!selectedTier) {
        setError('Please select a tier');
        setLoading(false);
        return;
      }
      metadata = {
        credit_type: 'paid',
        tier_id: selectedTier.id,
        tier_name: selectedTier.name,
        uzs_amount: selectedTier.uzs_price,
        exchange_rate: currentExchangeRate,
        usd_amount: currentExchangeRate ? selectedTier.uzs_price / currentExchangeRate : null,
      };
    } else {
      metadata = {
        credit_type: 'gift',
        gift_value_uzs: Number(amount) * 1000,
      };
      if (reason.trim()) metadata.reason = reason.trim();
    }

    const result = await onSave(user.id, Number(amount), description || 'Admin top-up', metadata);

    if (result.success) {
      handleClose();
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  const isSubmitDisabled = loading || (creditType === 'paid' ? !selectedTierId : !amount || Number(amount) < 1);

  return (
    <AnimatePresence>
      {isOpen && user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-lg bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex justify-between items-center p-6 border-b border-white/5">
              <h3 className="text-xl font-bold text-white">Top Up Credits</h3>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* User Info */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1">
                <p className="text-white font-medium">{user.name}</p>
                {user.phone_number && <p className="text-white/40 text-sm">{user.phone_number}</p>}
                {user.email && <p className="text-white/40 text-sm">{user.email}</p>}
                <p className="text-indigo-400 text-sm font-semibold mt-2">
                  Current balance: {user.credits} credits
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Credit Type Toggle */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Type</label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setCreditType('paid'); setAmount(''); setSelectedTierId(''); }}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        creditType === 'paid'
                          ? 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-400'
                          : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                      }`}>
                      Paid
                    </button>
                    <button type="button" onClick={() => { setCreditType('gift'); setAmount(''); setSelectedTierId(''); }}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        creditType === 'gift'
                          ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
                          : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                      }`}>
                      Gift
                    </button>
                  </div>
                </div>

                {/* Paid Mode: Tier Dropdown */}
                {creditType === 'paid' && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Select Tier</label>
                    <select
                      value={selectedTierId}
                      onChange={(e) => handleTierSelect(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none"
                    >
                      <option value="" className="bg-[#111] text-white/40">Choose a tier...</option>
                      {tiers.map((tier) => (
                        <option key={tier.id} value={tier.id} className="bg-[#111] text-white">
                          {tier.name} - {tier.credit_amount} credits ({Number(tier.uzs_price).toLocaleString()} UZS)
                        </option>
                      ))}
                    </select>

                    {selectedTier && (
                      <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 space-y-1">
                        <div className="flex items-center gap-2 text-indigo-400 text-sm font-medium">
                          <CheckCircle className="w-4 h-4" />
                          {selectedTier.name}: {selectedTier.credit_amount} credits
                        </div>
                        <p className="text-white/60 text-xs ml-6">
                          Price: {Number(selectedTier.uzs_price).toLocaleString()} UZS
                          {currentExchangeRate && (
                            <> (~${(selectedTier.uzs_price / currentExchangeRate).toFixed(2)} at {currentExchangeRate.toLocaleString()})</>
                          )}
                        </p>
                      </div>
                    )}

                    {!currentExchangeRate && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                        <span>No exchange rate available. USD calculation unavailable.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Gift Mode: Free-form Amount */}
                {creditType === 'gift' && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Amount</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                      placeholder="100"
                    />
                    {amount && Number(amount) > 0 && (
                      <p className="text-amber-400 text-xs ml-1">
                        Gift value: {(Number(amount) * 1000).toLocaleString()} UZS
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Description (optional)</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                    placeholder="Admin top-up"
                  />
                </div>

                {/* Reason (optional) */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Reason (optional)</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                    placeholder="e.g. Bug compensation, promotional gift"
                  />
                </div>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5" />
                      <span>Top Up</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TopUpForm;
