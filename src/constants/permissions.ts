// Admin permission types, constants, and helpers

export type Resource = 'dashboard' | 'categories' | 'subcategories' | 'workflows' | 'workflow_types' | 'review' | 'workflow_stats' | 'ratings' | 'generations' | 'users' | 'financials' | 'marketing' | 'configs' | 'admins';

export type Action = 'view' | 'manage';

export const RESOURCES: Resource[] = [
  'dashboard',
  'categories',
  'subcategories',
  'workflows',
  'workflow_types',
  'review',
  'workflow_stats',
  'ratings',
  'generations',
  'users',
  'financials',
  'marketing',
  'configs',
  'admins',
];

export const RESOURCE_LABELS: Record<Resource, string> = {
  dashboard: 'Dashboard',
  categories: 'Categories',
  subcategories: 'Subcategories',
  workflows: 'Workflows',
  workflow_types: 'Workflow Types',
  review: 'Review',
  workflow_stats: 'Workflow Stats',
  ratings: 'Ratings',
  generations: 'Generations',
  users: 'Users',
  financials: 'Financials',
  marketing: 'Marketing',
  configs: 'Configs',
  admins: 'Admins',
};

export interface AdminPermission {
  id: string;
  admin_id: string;
  resource: Resource;
  can_view: boolean;
  can_manage: boolean;
}

export interface AdminUser {
  id: string;
  user_id: string;
  is_super_admin: boolean;
  created_at: string;
  created_by: string | null;
  email?: string;
  name?: string;
  phone_number?: string;
  permissions: AdminPermission[];
}

export type PermissionMap = Record<Resource, { can_view: boolean; can_manage: boolean }>;

export function createEmptyPermissionMap(): PermissionMap {
  return Object.fromEntries(
    RESOURCES.map((r) => [r, { can_view: false, can_manage: false }])
  ) as PermissionMap;
}

export function createFullPermissionMap(): PermissionMap {
  return Object.fromEntries(
    RESOURCES.map((r) => [r, { can_view: true, can_manage: true }])
  ) as PermissionMap;
}

export function permissionsToMap(permissions: AdminPermission[]): PermissionMap {
  const map = createEmptyPermissionMap();
  for (const p of permissions) {
    if (map[p.resource]) {
      map[p.resource] = { can_view: p.can_view, can_manage: p.can_manage };
    }
  }
  return map;
}

export interface NavGroup {
  key: string;
  label: string | null;
  resources: Resource[];
}

export const NAV_GROUPS: NavGroup[] = [
  { key: 'main', label: null, resources: ['dashboard'] },
  { key: 'content', label: 'CONTENT', resources: ['categories', 'subcategories', 'workflows', 'workflow_types', 'review'] },
  { key: 'insights', label: 'INSIGHTS', resources: ['workflow_stats', 'ratings', 'generations'] },
  { key: 'finance', label: 'FINANCE', resources: ['financials'] },
  { key: 'marketing', label: 'MARKETING', resources: ['marketing'] },
  { key: 'system', label: 'SYSTEM', resources: ['users', 'configs', 'admins'] },
];

export const RESOURCE_ROUTE_MAP: Record<string, Resource> = {
  '/dashboard': 'dashboard',
  '/categories': 'categories',
  '/subcategories': 'subcategories',
  '/workflows': 'workflows',
  '/workflow-types': 'workflow_types',
  '/workflows/review': 'review',
  '/workflow-stats': 'workflow_stats',
  '/ratings': 'ratings',
  '/generations': 'generations',
  '/users': 'users',
  '/financials': 'financials',
  '/marketing/ab-testing': 'marketing',
  '/marketing/campaigns': 'marketing',
  '/marketing': 'marketing',
  '/configs': 'configs',
  '/admins': 'admins',
};
