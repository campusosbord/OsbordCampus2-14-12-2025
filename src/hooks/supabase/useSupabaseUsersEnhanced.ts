
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SupabaseUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'student';
  avatar?: string;
  created_at: string;
  updated_at: string;
}

export const useSupabaseUsersEnhanced = (shouldFetch: boolean = false) => {
  const { isAuthenticated, user: authUser } = useAuth();
  const [users, setUsers] = useState<SupabaseUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<Set<string>>(new Set());
  
  // Throttling refs
  const updateTimeoutRef = useRef<NodeJS.Timeout>();
  const lastUpdateRef = useRef<number>(0);

  const fetchUsers = useCallback(async () => {
    if (!shouldFetch || !isAuthenticated || !authUser) {
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single();

      if (profileError || !profileData) {
        setUsers([]);
        return;
      }

      if (profileData.role === 'admin') {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, name, email, role, avatar, created_at, updated_at')
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        setUsers(data || []);
      } else {
        setUsers([]);
      }

    } catch (error) {
      console.error('Error in fetchUsers:', error);
      setError('Error loading users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [shouldFetch, isAuthenticated, authUser?.id]);

  useEffect(() => {
    if (shouldFetch && isAuthenticated && authUser) {
      fetchUsers();
    } else {
      setUsers([]);
      setLoading(false);
    }
  }, [fetchUsers, shouldFetch, isAuthenticated, authUser?.id]);

  const createUser = async (userData: {
    name: string;
    email: string;
    role: 'admin' | 'instructor' | 'student';
    password?: string;
  }) => {
    try {
      // Input validation
      if (!userData.name?.trim() || !userData.email?.trim() || !userData.role) {
        const error = 'All fields are required';
        toast.error(error);
        return { error };
      }

      const normalizedEmail = userData.email.toLowerCase().trim();

      // Check for existing email
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (existingProfile) {
        const error = 'User with this email already exists';
        toast.error(error);
        return { error };
      }

      // Create user via Edge Function
      const { data, error } = await supabase.functions.invoke('create-user', {
        body: {
          name: userData.name.trim(),
          email: normalizedEmail,
          role: userData.role,
          password: userData.password
        }
      });

      if (error) {
        toast.error(`Connection error: ${error.message}`);
        return { error: error.message };
      }

      if (data?.error) {
        let errorMessage = data.error;
        
        switch (data.code) {
          case 'EMAIL_EXISTS':
            errorMessage = 'A user with this email already exists';
            break;
          case 'WEAK_PASSWORD':
            errorMessage = 'Password does not meet minimum requirements';
            break;
          case 'MISSING_FIELDS':
            errorMessage = 'Required fields are missing';
            break;
          case 'ORPHANED_AUTH_USER':
            errorMessage = 'User exists in auth system. Please try again or contact administrator.';
            break;
        }
        
        toast.error(errorMessage);
        return { error: data.error };
      }

      if (data?.success) {
        toast.success(data.message || 'User created successfully');
        
        // Refresh users list
        fetchUsers();
        
        return { data: data.user };
      }

      toast.error('Unexpected error creating user');
      return { error: 'Unexpected response from server' };

    } catch (error) {
      console.error('Create user exception:', error);
      toast.error('Connection error creating user');
      return { error: 'Connection error creating user' };
    }
  };

  const updateUser = async (id: string, updates: Partial<SupabaseUser>) => {
    try {
      if (!id || !updates) {
        toast.error('ID and updates are required');
        return { error: 'ID and updates are required' };
      }

      // Throttling to prevent multiple rapid updates
      const now = Date.now();
      if (now - lastUpdateRef.current < 500) {
        return { error: 'Please wait before making another update' };
      }
      lastUpdateRef.current = now;

      // Add user to updating set
      setUpdating(prev => new Set([...prev, id]));

      // Prepare update data
      const updateData: any = {};
      if (updates.name) updateData.name = updates.name;
      if (updates.email) updateData.email = updates.email;
      if (updates.role) updateData.role = updates.role;
      updateData.updated_at = new Date().toISOString();

      // Update database
      const { data, error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        toast.error(`Error: ${error.message}`);
        return { error: error.message };
      }

      // Update local state efficiently
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === id ? { ...user, ...data } : user
        )
      );

      toast.success('User updated successfully');
      return { data };

    } catch (error) {
      console.error('Update user exception:', error);
      toast.error('Error updating user');
      return { error: 'Error updating user' };
    } finally {
      // Remove user from updating set
      setUpdating(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const deleteUser = async (id: string) => {
    try {
      if (!id) {
        toast.error('User ID required');
        return { error: 'User ID required' };
      }

      // Delete user via Edge Function
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId: id }
      });

      if (error) {
        toast.error(`Error deleting user: ${error.message}`);
        return { error: error.message };
      }

      if (data?.error) {
        let errorMessage = data.error;
        
        if (data.code === 'MISSING_USER_ID') {
          errorMessage = 'User ID required';
        } else if (data.code === 'PROFILE_DELETE_ERROR') {
          errorMessage = 'Error deleting user profile';
        }
        
        toast.error(errorMessage);
        return { error: data.error };
      }

      if (data?.success) {
        if (data.warning) {
          toast.success(data.message, {
            description: 'Note: Additional manual cleanup may be required'
          });
        } else {
          toast.success(data.message || 'User deleted successfully');
        }
        
        // Refresh users list
        fetchUsers();
        
        return { success: true };
      }

      toast.error('Unexpected error deleting user');
      return { error: 'Unexpected response from server' };

    } catch (error) {
      console.error('Delete user exception:', error);
      toast.error('Connection error deleting user');
      return { error: 'Connection error deleting user' };
    }
  };

  const switchUserRole = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return { error: 'User not found' };

    const newRole = user.role === 'student' ? 'instructor' : 'student';
    return await updateUser(userId, { role: newRole });
  };

  return {
    users,
    loading,
    error,
    updating,
    createUser,
    updateUser,
    deleteUser,
    switchUserRole,
    refetch: fetchUsers
  };
};
