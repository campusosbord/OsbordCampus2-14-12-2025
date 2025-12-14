import { ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface AdminRouteProps {
  children: ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    let mounted = true;

    const checkAdminRole = async () => {
      if (!user || !isAuthenticated) {
        console.log('AdminRoute: No authenticated user');
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        console.log('AdminRoute: Checking admin role for user:', user.email);
        
        // Query the database function to check admin role
        const { data, error } = await supabase.rpc('is_admin');
        
        if (error) {
          console.error('AdminRoute: Error checking admin role:', error);
          setIsAdmin(false);
          toast.error('Error verificando permisos de administrador');
        } else {
          console.log('AdminRoute: Admin check result:', data);
          if (mounted) {
            setIsAdmin(data === true);
            
            // Debug: Also check profile table directly for comparison
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', user.id)
              .single();
              
            if (!profileError && profile) {
              console.log('AdminRoute: Profile role from DB:', profile.role);
            }
          }
        }
      } catch (error) {
        console.error('AdminRoute: Unexpected error checking admin role:', error);
        if (mounted) {
          setIsAdmin(false);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    if (!authLoading) {
      checkAdminRole();
    }

    return () => {
      mounted = false;
    };
  }, [user, isAuthenticated, authLoading]);

  // Show loading skeleton while checking authentication or admin status
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  // Redirect to auth if not authenticated
  if (!isAuthenticated) {
    console.log('AdminRoute: User not authenticated, redirecting to /auth');
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Redirect to dashboard if not admin
  if (isAdmin === false) {
    console.log('AdminRoute: User is not admin, redirecting to dashboard');
    toast.error('Acceso denegado. Solo los administradores pueden acceder a esta sección.');
    return <Navigate to="/" replace />;
  }

  // Render children if user is admin
  console.log('AdminRoute: User is admin, rendering protected content');
  return <>{children}</>;
}