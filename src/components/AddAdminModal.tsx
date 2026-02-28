import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Loader2, Search, UserPlus, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyPermissionMap, PermissionMap } from '../constants/permissions';
import PermissionEditor from './PermissionEditor';

interface AddAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (userId: string, permissions: PermissionMap) => Promise<{ success: boolean; error?: string }>;
  searchUsers: (query: string) => Promise<any[]>;
}

const AddAdminModal: React.FC<AddAdminModalProps> = ({ isOpen, onClose, onAdd, searchUsers }) => {
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [permissions, setPermissions] = useState<PermissionMap>(createEmptyPermissionMap());
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const resetState = useCallback(() => {
    setStep(1);
    setQuery('');
    setResults([]);
    setSearching(false);
    setSelectedUser(null);
    setPermissions(createEmptyPermissionMap());
    setAdding(false);
    setError(null);
  }, []);

  const handleClose = () => {
    resetState();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    if (!query.trim()) {
      setResults([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      const users = await searchUsers(query.trim());
      setResults(users);
      setSearching(false);
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, isOpen, searchUsers]);

  const handleSelectUser = (user: any) => {
    setSelectedUser(user);
    setPermissions(createEmptyPermissionMap());
    setError(null);
    setStep(2);
  };

  const handleBack = () => {
    setStep(1);
    setError(null);
  };

  const handleAdd = async () => {
    if (!selectedUser) return;
    setAdding(true);
    setError(null);
    const result = await onAdd(selectedUser.id, permissions);
    if (result.success) {
      handleClose();
    } else {
      setError(result.error || 'Failed to add admin');
      setAdding(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="w-full max-w-lg bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-white/5">
              <div>
                <h3 className="text-xl font-bold text-white">Add Admin</h3>
                <p className="text-white/40 text-sm mt-0.5">
                  Step {step} of 2: {step === 1 ? 'Select User' : 'Set Permissions'}
                </p>
              </div>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {step === 1 && (
                <>
                  {/* Search */}
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                      type="text"
                      placeholder="Search by name or email..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      autoFocus
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 transition-all text-sm"
                    />
                  </div>

                  {/* Results */}
                  {searching ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                    </div>
                  ) : results.length > 0 ? (
                    <div className="space-y-1">
                      {results.map((user) => (
                        <button
                          key={user.id}
                          onClick={() => handleSelectUser(user)}
                          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors text-left group"
                        >
                          <div>
                            <p className="text-white font-medium text-sm">{user.name || 'No Name'}</p>
                            <p className="text-white/40 text-xs">{user.email || user.phone_number || '—'}</p>
                          </div>
                          <span className="text-indigo-400 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                            Select
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : query.trim() ? (
                    <div className="text-center py-8 text-white/20 text-sm">
                      No users found
                    </div>
                  ) : (
                    <div className="text-center py-8 text-white/20 text-sm">
                      Type to search for users
                    </div>
                  )}
                </>
              )}

              {step === 2 && selectedUser && (
                <>
                  {/* Back button */}
                  <button
                    onClick={handleBack}
                    className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>

                  {/* Selected user card */}
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <p className="text-white font-medium">{selectedUser.name || 'No Name'}</p>
                    <p className="text-white/40 text-sm">{selectedUser.email || selectedUser.phone_number || '—'}</p>
                  </div>

                  {/* Permission editor */}
                  <PermissionEditor
                    permissions={permissions}
                    onChange={setPermissions}
                    excludeResources={['admins']}
                  />

                  {/* Error */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>

            {/* Footer */}
            {step === 2 && (
              <div className="p-6 border-t border-white/5">
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAdd}
                    disabled={adding}
                    className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                  >
                    {adding ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Adding...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-5 h-5" />
                        <span>Add Admin</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AddAdminModal;
