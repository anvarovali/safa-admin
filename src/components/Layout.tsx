import { BarChart3, Boxes, ClipboardCheck, DollarSign, FolderTree, Layers, LayoutGrid, LogOut, Megaphone, Settings, ShieldCheck, Star, Users, Workflow } from 'lucide-react';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV_GROUPS, Resource } from '../constants/permissions';
import { useAuth } from '../context/AuthContext';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut, hasPermission, isSuperAdmin } = useAuth();
  const location = useLocation();

  const allNavItems: { name: string; path: string; icon: React.ReactNode; resource: Resource }[] = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutGrid className="w-5 h-5" />, resource: 'dashboard' },
    { name: 'Categories', path: '/categories', icon: <LayoutGrid className="w-5 h-5" />, resource: 'categories' },
    { name: 'Subcategories', path: '/subcategories', icon: <FolderTree className="w-5 h-5" />, resource: 'subcategories' },
    { name: 'Workflows', path: '/workflows', icon: <Workflow className="w-5 h-5" />, resource: 'workflows' },
    { name: 'Workflow Types', path: '/workflow-types', icon: <Boxes className="w-5 h-5" />, resource: 'workflow_types' },
    { name: 'Review', path: '/workflows/review', icon: <ClipboardCheck className="w-5 h-5" />, resource: 'review' },
    { name: 'Workflow Stats', path: '/workflow-stats', icon: <BarChart3 className="w-5 h-5" />, resource: 'workflow_stats' },
    { name: 'Ratings', path: '/ratings', icon: <Star className="w-5 h-5" />, resource: 'ratings' },
    { name: 'Generations', path: '/generations', icon: <Layers className="w-5 h-5" />, resource: 'generations' },
    { name: 'Users', path: '/users', icon: <Users className="w-5 h-5" />, resource: 'users' },
    { name: 'Financials', path: '/financials', icon: <DollarSign className="w-5 h-5" />, resource: 'financials' as Resource },
    { name: 'Marketing', path: '/marketing', icon: <Megaphone className="w-5 h-5" />, resource: 'marketing' as Resource },
    { name: 'Configs', path: '/configs', icon: <Settings className="w-5 h-5" />, resource: 'configs' },
    { name: 'Admins', path: '/admins', icon: <ShieldCheck className="w-5 h-5" />, resource: 'admins' },
  ];

  const navItems = allNavItems.filter((item) => hasPermission(item.resource, 'view'));

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-white/2 backdrop-blur-md flex flex-col sticky top-0 h-screen">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">Safa Admin</span>
          </div>

          <nav className="space-y-1">
            {(() => {
              const navItemMap = new Map(navItems.map((item) => [item.resource, item]));
              return NAV_GROUPS.map((group) => {
                const groupItems = group.resources
                  .map((r) => navItemMap.get(r))
                  .filter((item): item is NonNullable<typeof item> => !!item);
                if (groupItems.length === 0) return null;
                return (
                  <div key={group.key}>
                    {group.label && (
                      <div className="text-[10px] font-bold tracking-widest text-white/20 mt-6 mb-2 px-4">
                        {group.label}
                      </div>
                    )}
                    {groupItems.map((item) => {
                      const isExact = location.pathname === item.path;
                      const isPrefix = location.pathname.startsWith(item.path + '/');
                      const hasMoreSpecificMatch = !isExact && isPrefix &&
                        navItems.some(other => other.path !== item.path && location.pathname.startsWith(other.path) && other.path.startsWith(item.path));
                      const isActive = isExact || (isPrefix && !hasMoreSpecificMatch);
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                            isActive
                              ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                              : 'text-white/40 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {item.icon}
                          <span className="font-medium">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                );
              });
            })()}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-white/5">
          <div className="flex items-center gap-3 mb-6 px-2">
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-indigo-400">
                {isSuperAdmin ? 'Super Admin' : 'Administrator'}
              </span>
              <span className="text-[10px] text-white/30 truncate">{user?.email}</span>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white/40 hover:text-red-400 hover:bg-red-500/5 transition-all border border-transparent hover:border-red-500/10"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-bold">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="px-8 py-12">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
