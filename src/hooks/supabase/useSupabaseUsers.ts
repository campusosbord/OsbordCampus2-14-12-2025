
import { useState, useEffect } from 'react';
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

export const useSupabaseUsers = (shouldFetch: boolean = false, enableRealtime: boolean = false) => {
  const { isAuthenticated, user: authUser } = useAuth();
  const [users, setUsers] = useState<SupabaseUser[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchUsers = async () => {
    console.log('=== useSupabaseUsers.fetchUsers START ===');
    console.log('🔍 CRITICAL DEBUG - fetchUsers params:', {
      shouldFetch,
      isAuthenticated,
      authUser: authUser ? { id: authUser.id, email: authUser.email } : null
    });

    if (!shouldFetch || !isAuthenticated || !authUser) {
      console.log('❌ Skipping fetch - conditions not met:', {
        shouldFetch,
        isAuthenticated,
        hasAuthUser: !!authUser
      });
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      // Verificación de sesión simplificada
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        console.log('❌ Session invalid, skipping user fetch:', sessionError);
        setUsers([]);
        return;
      }

      console.log('✅ Session valid, fetching profile...');

      // Verificación de perfil del usuario actual
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single();

      if (profileError || !profileData) {
        console.log('❌ Profile check failed:', profileError);
        setUsers([]);
        return;
      }

      console.log('✅ Profile fetched:', { role: profileData.role });

      // Obtener usuarios basado en el rol
      let query = supabase
        .from('profiles')
        .select('id, name, email, role, avatar, created_at, updated_at')
        .order('created_at', { ascending: false });

      let data, error;

      if (profileData.role === 'admin') {
        console.log('👑 Admin user - fetching all users');
        // Admin ve todos los usuarios
        const result = await query;
        data = result.data;
        error = result.error;
      } else if (profileData.role === 'instructor') {
        console.log('👨‍🏫 Instructor user - fetching assigned students');

        // Instructores ven estudiantes que tienen asignaciones a sus cursos
        const { data: instructorCourses, error: coursesError } = await supabase
          .from('courses')
          .select('id')
          .eq('instructor_id', authUser.id);

        console.log('📚 Instructor courses query result:', {
          courses: instructorCourses,
          error: coursesError,
          count: instructorCourses?.length || 0
        });

        if (coursesError) {
          console.error('❌ Error fetching instructor courses:', coursesError);
          setUsers([]);
          return;
        }

        if (instructorCourses && instructorCourses.length > 0) {
          const courseIds = instructorCourses.map(course => course.id);
          console.log('🔍 Course IDs for assignments query:', courseIds);

          // Obtener estudiantes con asignaciones activas a cursos del instructor
          const { data: assignments, error: assignmentsError } = await supabase
            .from('course_assignments')
            .select('student_id')
            .in('course_id', courseIds);

          console.log('📝 Assignments query result:', {
            assignments,
            error: assignmentsError,
            count: assignments?.length || 0
          });

          if (assignmentsError) {
            console.error('❌ Error fetching assignments:', assignmentsError);
            setUsers([]);
            return;
          }

          if (assignments && assignments.length > 0) {
            const studentIds = [...new Set(assignments.map(a => a.student_id))];
            console.log('👥 Unique student IDs found:', studentIds);

            const result = await supabase
              .from('profiles')
              .select('id, name, email, role, avatar, created_at, updated_at')
              .in('id', studentIds)
              .order('created_at', { ascending: false });

            data = result.data;
            error = result.error;

            console.log('👥 Students profiles query result:', {
              students: data,
              error,
              count: data?.length || 0
            });
          } else {
            console.log('📝 No assignments found for instructor courses');
            data = [];
            error = null;
          }
        } else {
          console.log('📚 No courses found for instructor');
          data = [];
          error = null;
        }
      } else {
        console.log('👤 Student user - no users visible');
        // Estudiantes no ven otros usuarios
        data = [];
        error = null;
      }

      if (error) {
        console.error('❌ Final query error:', error);
        throw error;
      }

      console.log('✅ Final users result:', {
        usersCount: data?.length || 0,
        users: data?.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role })) || []
      });

      setUsers(data || []);

    } catch (error) {
      console.error('❌ Error in fetchUsers:', error);
      setUsers([]);
    } finally {
      setLoading(false);
      console.log('=== useSupabaseUsers.fetchUsers END ===');
    }
  };

  useEffect(() => {
    if (shouldFetch && isAuthenticated && authUser) {
      fetchUsers();

      // OPTIMIZED: Only subscribe to realtime if explicitly enabled
      // This saves Supabase connection limits (200 max on free tier)
      if (enableRealtime) {
        console.log('📡 Realtime subscription ENABLED for profiles');
        const subscription = supabase
          .channel('profiles-changes-optimized')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'profiles'
            },
            (payload) => {
              console.log('Real-time profile change detected:', payload.eventType);
              fetchUsers();
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(subscription);
        };
      } else {
        console.log('📡 Realtime subscription DISABLED for profiles (saving connections)');
      }
    } else {
      setUsers([]);
      setLoading(false);
    }
  }, [shouldFetch, isAuthenticated, authUser?.id, enableRealtime]);

  const checkEmailExists = async (email: string): Promise<boolean> => {
    try {
      console.log('Checking if email exists:', email);

      if (!email || typeof email !== 'string') {
        console.log('Invalid email provided');
        return false;
      }

      const normalizedEmail = email.toLowerCase().trim();

      const { data, error } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking email:', error);
        return false;
      }

      const exists = !!data;
      console.log('Email exists check result:', { email: normalizedEmail, exists });
      return exists;
    } catch (error) {
      console.error('Exception checking email:', error);
      return false;
    }
  };

  const createUser = async (userData: {
    name: string;
    email: string;
    role: 'admin' | 'instructor' | 'student';
    password?: string;
  }) => {
    console.log('=== createUser START ===');
    console.log('Creating user via Edge Function:', userData.email, userData.role);

    try {
      // Validar datos de entrada
      if (!userData.name || !userData.email || !userData.role) {
        toast.error('Todos los campos son requeridos');
        return { error: 'Missing required fields' };
      }

      const normalizedEmail = userData.email.toLowerCase().trim();

      const emailExists = await checkEmailExists(normalizedEmail);
      if (emailExists) {
        console.log('Email already exists in database');
        toast.error('Un usuario con este email ya está registrado');
        return { error: 'Email already exists' };
      }

      const { data, error } = await supabase.functions.invoke('create-user', {
        body: {
          name: userData.name.trim(),
          email: normalizedEmail,
          role: userData.role,
          password: userData.password
        }
      });

      console.log('Edge Function response:', { data, error });

      if (error) {
        console.error('Edge Function error:', error);
        let errorMessage = 'Error al crear usuario';
        if (error.message?.includes('email')) {
          errorMessage = 'Error relacionado con el email';
        } else if (error.message?.includes('password')) {
          errorMessage = 'Error con la contraseña';
        }
        toast.error(`${errorMessage}: ${error.message}`);
        return { error: error.message };
      }

      if (data?.error) {
        console.error('Edge Function returned error:', data.error);
        let errorMessage = data.error;
        if (data.code === 'EMAIL_EXISTS') {
          errorMessage = 'Un usuario con este email ya está registrado';
        } else if (data.code === 'WEAK_PASSWORD') {
          errorMessage = 'La contraseña no cumple con los requisitos mínimos';
        } else if (data.code === 'MISSING_FIELDS') {
          errorMessage = 'Faltan campos obligatorios';
        } else if (data.code === 'ORPHANED_AUTH_USER') {
          errorMessage = 'Error: Usuario existe en sistema. Intente nuevamente o contacte al administrador.';
        }
        toast.error(errorMessage);
        return { error: data.error };
      }

      if (data?.success) {
        console.log('User created successfully via Edge Function:', data.user);
        toast.success(data.message || 'Usuario creado exitosamente');
        return { data: data.user };
      }

      console.error('Unexpected response from Edge Function:', data);
      toast.error('Error inesperado al crear usuario');
      return { error: 'Unexpected response from server' };

    } catch (error) {
      console.error('Create user exception:', error);
      toast.error('Error de conexión al crear usuario');
      return { error: 'Connection error creating user' };
    } finally {
      console.log('=== createUser END ===');
    }
  };

  const updateUser = async (id: string, updates: Partial<SupabaseUser>) => {
    console.log('Updating user:', id, updates);

    try {
      if (!id || !updates) {
        throw new Error('ID and updates are required');
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Update user error:', error);
        toast.error('Error al actualizar el usuario');
        return { error: error.message };
      }

      console.log('User updated successfully:', data);
      toast.success('Usuario actualizado exitosamente');
      return { data };
    } catch (error) {
      console.error('Update user exception:', error);
      toast.error('Error al actualizar el usuario');
      return { error: 'Error updating user' };
    }
  };

  const deleteUser = async (id: string) => {
    console.log('=== deleteUser START ===');
    console.log('Deleting user via Edge Function:', id);

    try {
      if (!id) {
        toast.error('ID de usuario requerido');
        return { error: 'User ID required' };
      }

      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId: id }
      });

      console.log('Delete Edge Function response:', { data, error });

      if (error) {
        console.error('Delete Edge Function error:', error);
        toast.error(`Error al eliminar usuario: ${error.message}`);
        return { error: error.message };
      }

      if (data?.error) {
        console.error('Delete Edge Function returned error:', data.error);
        let errorMessage = data.error;

        if (data.code === 'MISSING_USER_ID') {
          errorMessage = 'ID de usuario requerido';
        } else if (data.code === 'PROFILE_DELETE_ERROR') {
          errorMessage = 'Error al eliminar perfil de usuario';
        }

        toast.error(errorMessage);
        return { error: data.error };
      }

      if (data?.success) {
        console.log('User deleted successfully via Edge Function');
        if (data.warning) {
          console.warn('Delete warning:', data.warning);
          toast.success(data.message, {
            description: 'Nota: Puede ser necesaria limpieza manual adicional'
          });
        } else {
          toast.success(data.message || 'Usuario eliminado exitosamente');
        }
        return { success: true };
      }

      console.error('Unexpected delete response:', data);
      toast.error('Error inesperado al eliminar usuario');
      return { error: 'Unexpected response from server' };

    } catch (error) {
      console.error('Delete user exception:', error);
      toast.error('Error de conexión al eliminar usuario');
      return { error: 'Connection error deleting user' };
    } finally {
      console.log('=== deleteUser END ===');
    }
  };

  const getUsersByRole = (role: 'admin' | 'instructor' | 'student') => {
    return users.filter(user => user.role === role);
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
    createUser,
    updateUser,
    deleteUser,
    getUsersByRole,
    switchUserRole,
    refetch: fetchUsers,
    checkEmailExists
  };
};
