import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, CreditCard, FlaskConical, Loader2, Search, Users } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useToast } from '../components/ToastProvider';
import TopUpForm from '../components/TopUpForm';
import { useAuth } from '../context/AuthContext';
import { useCreditTiers } from '../hooks/useCreditTiers';
import { useExchangeRates } from '../hooks/useExchangeRates';
import { useUsers, User } from '../hooks/useUsers';

type UserSortField = 'name' | 'credits' | 'created_at' | 'app_version';
type SortDirection = 'asc' | 'desc';

const UsersPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('users', 'manage');
  const { users, loading, error, topUpCredits, toggleTestUser } = useUsers();
  const { activeTiers } = useCreditTiers();
  const { getCurrentRate } = useExchangeRates();
  const { success, error: toastError } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [topUpUser, setTopUpUser] = useState<User | null>(null);
  const [hideTestUsers, setHideTestUsers] = useState(false);
  const [sortField, setSortField] = useState<UserSortField>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleTopUp = async (userId: string, amount: number, description: string, metadata?: Record<string, any>) => {
    const result = await topUpCredits(userId, amount, description, metadata);
    if (result.success) {
      success(`Successfully topped up ${amount} credits`);
    } else {
      toastError(result.error || 'Failed to top up credits');
    }
    return result;
  };

  const filteredUsers = users.filter(user => {
    if (hideTestUsers && user.is_test_user) return false;
    return (
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.phone_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const handleSort = (field: UserSortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
        return prev;
      }
      setSortDirection('desc');
      return field;
    });
  };

  const SortIcon = ({ field }: { field: UserSortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-white/20" />;
    return sortDirection === 'desc'
      ? <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
      : <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const dir = sortDirection === 'asc' ? 1 : -1;
    if (sortField === 'credits') {
      return (a.credits - b.credits) * dir;
    }
    if (sortField === 'created_at') {
      return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
    }
    const aVal = (a[sortField] ?? '').toString().toLowerCase();
    const bVal = (b[sortField] ?? '').toString().toLowerCase();
    return aVal.localeCompare(bVal) * dir;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatRelativeTime = (dateString: string | null) => {
    if (!dateString) return null;
    const now = Date.now();
    const then = new Date(dateString).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay}d ago`;
    return formatDate(dateString);
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Users className="w-8 h-8 text-indigo-500" />
              Users
            </h1>
            <p className="text-white/40 mt-1">Manage users and credit balances</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3">
          <div className="relative group flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
            />
          </div>
          <button
            onClick={() => setHideTestUsers((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-4 rounded-2xl border text-sm font-medium transition-colors whitespace-nowrap ${
              hideTestUsers
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                : 'bg-white/5 border-white/10 text-white/40 hover:text-white/60'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            {hideTestUsers ? 'Test Hidden' : 'Hide Test'}
          </button>
        </div>

        {/* Content Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading users...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading users: {error}</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No users found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none" onClick={() => handleSort('name')}>
                      <div className="flex items-center gap-1.5">Name <SortIcon field="name" /></div>
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none" onClick={() => handleSort('credits')}>
                      <div className="flex items-center gap-1.5">Credits <SortIcon field="credits" /></div>
                    </th>
                    {canManage && <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>}
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none" onClick={() => handleSort('created_at')}>
                      <div className="flex items-center gap-1.5">Joined <SortIcon field="created_at" /></div>
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Device</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors select-none" onClick={() => handleSort('app_version')}>
                      <div className="flex items-center gap-1.5">Version <SortIcon field="app_version" /></div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {sortedUsers.map((user) => (
                      <motion.tr
                        key={user.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4 font-medium">
                          <div className="flex items-center gap-2">
                            <Link to={`/users/${user.id}`} className="text-white hover:text-indigo-400 transition-colors">
                              {user.name || 'No Name'}
                            </Link>
                            {user.is_test_user && (
                              <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full text-xs font-semibold">
                                <FlaskConical className="w-3 h-3" />
                                Test
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-white/60">{user.phone_number || '-'}</td>
                        <td className="px-6 py-4 text-white/60">{user.email || '-'}</td>
                        <td className="px-6 py-4">
                          <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full text-sm font-semibold">
                            {user.credits}
                          </span>
                        </td>
                        {canManage && (
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setTopUpUser(user)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 transition-colors text-sm font-medium"
                              >
                                <CreditCard className="w-4 h-4" />
                                Top Up
                              </button>
                              <button
                                onClick={() => toggleTestUser(user.id, !user.is_test_user)}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                                  user.is_test_user
                                    ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20'
                                    : 'bg-white/5 border-white/10 text-white/40 hover:text-white/60 hover:bg-white/10'
                                }`}
                              >
                                <FlaskConical className="w-4 h-4" />
                                {user.is_test_user ? 'Unmark Test' : 'Mark Test'}
                              </button>
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4 text-white/40 text-sm">{formatDate(user.created_at)}</td>
                        <td className="px-6 py-4">
                          {user.device_model ? (
                            <div>
                              <p className="text-white/60 text-sm">{user.device_model}</p>
                              {user.os_version && <p className="text-white/30 text-xs">{user.os_version}</p>}
                            </div>
                          ) : (
                            <span className="text-white/20 text-sm">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {user.app_version ? (
                            <div>
                              <p className="text-white/60 text-sm">v{user.app_version}</p>
                              {user.last_active_at && (
                                <p className="text-white/30 text-xs">{formatRelativeTime(user.last_active_at)}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-white/20 text-sm">—</span>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <TopUpForm
        isOpen={!!topUpUser}
        user={topUpUser}
        onClose={() => setTopUpUser(null)}
        onSave={handleTopUp}
        tiers={activeTiers}
        currentExchangeRate={getCurrentRate()?.uzs_per_usd ?? null}
      />
    </Layout>
  );
};

export default UsersPage;
