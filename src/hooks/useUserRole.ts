import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export type UserRole = 'admin' | 'instructor' | 'student';

export const useUserRole = () => {
  const { user, isAuthenticated } = useAuth();
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;

    const fetchUserRole = async () => {
      if (!user || !isAuthenticated) {
        if (mounted) {
          setRole('student');
          setIsAdmin(false);
          setLoading(false);
        }
        return;
      }

      try {
        // Query the profiles table to get the user role
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Error fetching user role:', error);
          if (mounted) {
            setRole('student');
            setIsAdmin(false);
          }
        } else if (profile) {
          const userRole = profile.role as UserRole;
          
          if (mounted) {
            setRole(userRole);
            setIsAdmin(userRole === 'admin');
          }

          // Double-check admin status using the database function for extra security
          if (userRole === 'admin') {
            try {
              const { data: adminCheck, error: adminError } = await supabase.rpc('is_admin');
              
              if (!adminError && mounted) {
                setIsAdmin(adminCheck === true);
              }
            } catch (adminError) {
              console.error('Error checking admin function:', adminError);
            }
          }
        }
      } catch (error) {
        console.error('Unexpected error fetching user role:', error);
        if (mounted) {
          setRole('student');
          setIsAdmin(false);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchUserRole();

    return () => {
      mounted = false;
    };
  }, [user, isAuthenticated]);

  return {
    role,
    isAdmin,
    loading,
    isInstructor: role === 'instructor' || role === 'admin',
    isStudent: role === 'student'
  };
};