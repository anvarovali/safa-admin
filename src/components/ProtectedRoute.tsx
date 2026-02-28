import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { RESOURCE_ROUTE_MAP, Resource } from '../constants/permissions';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login" replace />;
  }

  // Determine resource from current path
  const pathname = location.pathname;
  let resource: Resource | null = null;
  let requiresManage = false;

  // Check workflow editor routes first (require manage permission)
  if (pathname === '/workflows/new' || pathname.startsWith('/workflows/edit/')) {
    resource = 'workflows';
    requiresManage = true;
  } else if (pathname === '/workflows/review') {
    resource = 'workflows';
  } else {
    // Check exact match in route map
    resource = RESOURCE_ROUTE_MAP[pathname] ?? null;

    // If no exact match, try prefix match
    if (!resource) {
      for (const [route, res] of Object.entries(RESOURCE_ROUTE_MAP)) {
        if (pathname.startsWith(route + '/')) {
          resource = res;
          break;
        }
      }
    }
  }

  // Check permissions for the determined resource
  if (resource) {
    const action = requiresManage ? 'manage' : 'view';
    if (!hasPermission(resource, action)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
