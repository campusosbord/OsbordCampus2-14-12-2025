
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface LazyUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'student';
}

export const useSupabaseUsersLazy = () => {
  const { isAuthenticated } = useAuth();
  const [users, setUsers] = useState<LazyUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const fetchUsers = async () => {
    if (!isAuthenticated || loaded) {
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, email, role')
        .eq('role', 'student')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching lazy users:', error);
        toast.error('Error al cargar los usuarios');
        return;
      }

      const lazyUsers: LazyUser[] = (data || []).map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }));

      setUsers(lazyUsers);
      setLoaded(true);
    } catch (error) {
      console.error('Error fetching lazy users:', error);
      toast.error('Error al cargar los usuarios');
    } finally {
      setLoading(false);
    }
  };

  // Only fetch when explicitly called
  const loadUsers = () => {
    if (!loaded) {
      fetchUsers();
    }
  };

  return {
    users,
    loading,
    loaded,
    loadUsers
  };
};
