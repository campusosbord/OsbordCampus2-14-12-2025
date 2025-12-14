
import { ReactNode, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { useMaintenanceMode } from '@/hooks/useMaintenanceMode';
import { useSupabaseLMS } from '@/contexts/SupabaseLMSContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

export const ProtectedRoute = ({ 
  children, 
  requireAuth = true, 
  redirectTo = '/auth' 
}: ProtectedRouteProps) => {
  const { user, loading, isAuthenticated } = useAuth();
  const { maintenanceMode, loading: maintenanceLoading } = useMaintenanceMode();
  const { profile } = useSupabaseLMS();
  const location = useLocation();

  // Force redirect to maintenance when maintenance mode is enabled for connected users
  useEffect(() => {
    if (!maintenanceLoading && maintenanceMode.enabled) {
      const isMaintenancePage = location.pathname === '/maintenance';
      const isAuthPage = location.pathname === '/auth';
      const isAdmin = profile?.role === 'admin';
      
      if (!isAdmin && !isMaintenancePage && !isAuthPage) {
        // Use replace to force immediate redirect
        window.location.replace('/maintenance');
      }
    }
  }, [maintenanceMode.enabled, maintenanceLoading, location.pathname, profile?.role]);

  if (loading || maintenanceLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20">
        <div className="space-y-4 w-full max-w-md">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
        </div>
      </div>
    );
  }

  // Check maintenance mode - redirect non-admins to maintenance page
  // But allow access to auth, maintenance, and admin pages
  const isMaintenancePage = location.pathname === '/maintenance';
  const isAuthPage = location.pathname === '/auth';
  const isAdmin = profile?.role === 'admin';

  if (maintenanceMode.enabled && !isAdmin && !isMaintenancePage && !isAuthPage) {
    return <Navigate to="/maintenance" replace />;
  }

  // If user is trying to access maintenance page but maintenance is not enabled, redirect home
  if (isMaintenancePage && !maintenanceMode.enabled) {
    return <Navigate to="/" replace />;
  }

  if (requireAuth && !isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (!requireAuth && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
