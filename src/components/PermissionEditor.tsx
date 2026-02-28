import { BarChart3, Boxes, ClipboardCheck, DollarSign, FolderTree, LayoutGrid, Layers, Megaphone, Settings, ShieldCheck, Star, Users, Workflow } from 'lucide-react';
import React from 'react';
import {
  NAV_GROUPS,
  PermissionMap,
  Resource,
  RESOURCE_LABELS,
  RESOURCES,
} from '../constants/permissions';

interface PermissionEditorProps {
  permissions: PermissionMap;
  onChange: (p: PermissionMap) => void;
  disabled?: boolean;
  excludeResources?: Resource[];
}

const RESOURCE_ICONS: Record<Resource, React.ReactNode> = {
  dashboard: <LayoutGrid className="w-4 h-4" />,
  categories: <LayoutGrid className="w-4 h-4" />,
  subcategories: <FolderTree className="w-4 h-4" />,
  workflows: <Workflow className="w-4 h-4" />,
  workflow_types: <Boxes className="w-4 h-4" />,
  review: <ClipboardCheck className="w-4 h-4" />,
  workflow_stats: <BarChart3 className="w-4 h-4" />,
  ratings: <Star className="w-4 h-4" />,
  generations: <Layers className="w-4 h-4" />,
  users: <Users className="w-4 h-4" />,
  financials: <DollarSign className="w-4 h-4" />,
  marketing: <Megaphone className="w-4 h-4" />,
  configs: <Settings className="w-4 h-4" />,
  admins: <ShieldCheck className="w-4 h-4" />,
};

const Toggle: React.FC<{ checked: boolean; onChange: () => void; disabled?: boolean }> = ({
  checked,
  onChange,
  disabled,
}) => (
  <button
    type="button"
    onClick={onChange}
    disabled={disabled}
    className={`relative w-10 h-6 rounded-full transition-all duration-300 focus:outline-none ${
      checked ? 'bg-indigo-500' : 'bg-white/10'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
  >
    <div
      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 shadow-sm ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

const PermissionEditor: React.FC<PermissionEditorProps> = ({
  permissions,
  onChange,
  disabled = false,
  excludeResources = [],
}) => {
  const visibleResources = RESOURCES.filter((r) => !excludeResources.includes(r));

  const handleToggle = (resource: Resource, field: 'can_view' | 'can_manage') => {
    const current = permissions[resource];
    const updated = { ...permissions };

    if (field === 'can_manage') {
      const newManage = !current.can_manage;
      updated[resource] = {
        can_view: newManage ? true : current.can_view,
        can_manage: newManage,
      };
    } else {
      const newView = !current.can_view;
      updated[resource] = {
        can_view: newView,
        can_manage: newView ? current.can_manage : false,
      };
    }

    onChange(updated);
  };

  const handleGrantAll = () => {
    const updated = { ...permissions };
    for (const r of visibleResources) {
      updated[r] = { can_view: true, can_manage: true };
    }
    onChange(updated);
  };

  const handleRevokeAll = () => {
    const updated = { ...permissions };
    for (const r of visibleResources) {
      updated[r] = { can_view: false, can_manage: false };
    }
    onChange(updated);
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-[1fr_80px_80px] gap-2 px-4 py-3 border-b border-white/5 bg-white/5">
        <span className="text-xs font-bold text-white/40 uppercase tracking-wider">Section</span>
        <span className="text-xs font-bold text-white/40 uppercase tracking-wider text-center">View</span>
        <span className="text-xs font-bold text-white/40 uppercase tracking-wider text-center">Manage</span>
      </div>

      {/* Rows */}
      {NAV_GROUPS.map((group) => {
        const groupResources = group.resources.filter((r) => visibleResources.includes(r));
        if (groupResources.length === 0) return null;
        return (
          <React.Fragment key={group.key}>
            {group.label && (
              <div className="grid grid-cols-[1fr_80px_80px] gap-2 px-4 py-2 border-b border-white/5 bg-white/[0.02]">
                <span className="text-[10px] font-bold tracking-widest text-white/20 uppercase">{group.label}</span>
                <span />
                <span />
              </div>
            )}
            {groupResources.map((resource) => (
              <div
                key={resource}
                className="grid grid-cols-[1fr_80px_80px] gap-2 px-4 py-3 border-b border-white/5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-white/40">{RESOURCE_ICONS[resource]}</span>
                  <span className="text-sm text-white font-medium">{RESOURCE_LABELS[resource]}</span>
                </div>
                <div className="flex justify-center">
                  <Toggle
                    checked={permissions[resource].can_view}
                    onChange={() => handleToggle(resource, 'can_view')}
                    disabled={disabled}
                  />
                </div>
                <div className="flex justify-center">
                  <Toggle
                    checked={permissions[resource].can_manage}
                    onChange={() => handleToggle(resource, 'can_manage')}
                    disabled={disabled}
                  />
                </div>
              </div>
            ))}
          </React.Fragment>
        );
      })}

      {/* Quick actions */}
      <div className="flex items-center gap-4 px-4 py-3 border-t border-white/5">
        <button
          type="button"
          onClick={handleGrantAll}
          disabled={disabled}
          className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors disabled:opacity-50"
        >
          Grant All
        </button>
        <button
          type="button"
          onClick={handleRevokeAll}
          disabled={disabled}
          className="text-sm text-white/40 hover:text-white/60 transition-colors disabled:opacity-50"
        >
          Revoke All
        </button>
      </div>
    </div>
  );
};

export default PermissionEditor;
