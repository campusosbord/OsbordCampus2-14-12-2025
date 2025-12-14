
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface OptimizedAssignment {
  id: string;
  course_id: string;
  student_id: string;
  student_email?: string;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  assigned_at: string;
  expires_at?: string;
  course_title: string;
  student_name: string;
  student_email_fallback?: string;
}

export const useSupabaseAssignmentsOptimized = () => {
  const { isAuthenticated } = useAuth();
  const [assignments, setAssignments] = useState<OptimizedAssignment[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAssignments = async () => {
    if (!isAuthenticated) {
      setAssignments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Optimized query - get only essential data with minimal joins
      const { data, error } = await supabase
        .from('course_assignments')
        .select(`
          id,
          course_id,
          student_id,
          student_email,
          status,
          assigned_at,
          expires_at,
          course:courses!course_assignments_course_id_fkey(title),
          student:profiles!course_assignments_student_id_fkey(name, email)
        `)
        .order('assigned_at', { ascending: false });

      if (error) {
        console.error('Error fetching optimized assignments:', error);
        toast.error('Error al cargar las asignaciones');
        return;
      }

      const optimizedAssignments: OptimizedAssignment[] = (data || []).map(assignment => ({
        id: assignment.id,
        course_id: assignment.course_id,
        student_id: assignment.student_id,
        student_email: assignment.student_email,
        status: assignment.status,
        assigned_at: assignment.assigned_at,
        expires_at: assignment.expires_at,
        course_title: assignment.course?.title || 'Curso desconocido',
        student_name: assignment.student?.name || assignment.student_email || 'Estudiante desconocido',
        student_email_fallback: assignment.student?.email
      }));

      setAssignments(optimizedAssignments);
    } catch (error) {
      console.error('Error fetching optimized assignments:', error);
      toast.error('Error al cargar las asignaciones');
    } finally {
      setLoading(false);
    }
  };

  // Background sync function (called separately, not on every load)
  const syncAssignmentStatuses = async () => {
    try {
      const { error: syncError } = await supabase.rpc('sync_assignment_statuses');
      if (syncError) {
        console.warn('Warning syncing assignment statuses:', syncError);
      }

      const { error: updateError } = await supabase.rpc('update_expired_assignments');
      if (updateError) {
        console.warn('Warning updating expired assignments:', updateError);
      }
    } catch (error) {
      console.warn('Background sync failed:', error);
    }
  };

  useEffect(() => {
    fetchAssignments();
    
    // Run background sync after initial load
    const timer = setTimeout(syncAssignmentStatuses, 2000);
    
    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  const createAssignment = async (assignmentData: {
    course_id: string;
    student_id: string;
    expires_at?: string;
    duration_amount?: number;
    duration_unit?: string;
  }) => {
    try {
      const { data, error } = await supabase
        .from('course_assignments')
        .insert(assignmentData)
        .select(`
          id,
          course_id,
          student_id,
          student_email,
          status,
          assigned_at,
          expires_at,
          course:courses!course_assignments_course_id_fkey(title),
          student:profiles!course_assignments_student_id_fkey(name, email)
        `)
        .single();

      if (error) {
        console.error('Error creating assignment:', error);
        if (error.code === '23505') {
          toast.error('El estudiante ya tiene este curso asignado');
        } else {
          toast.error('Error al crear la asignación');
        }
        return { error: error.message };
      }

      await fetchAssignments();
      toast.success('Asignación creada exitosamente');
      return { data };
    } catch (error) {
      console.error('Exception creating assignment:', error);
      toast.error('Error al crear la asignación');
      return { error: 'Error creating assignment' };
    }
  };

  const deleteAssignment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('course_assignments')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting assignment:', error);
        toast.error('Error al eliminar la asignación');
        return { error: error.message };
      }

      await fetchAssignments();
      toast.success('Asignación eliminada exitosamente');
      return { success: true };
    } catch (error) {
      console.error('Exception deleting assignment:', error);
      toast.error('Error al eliminar la asignación');
      return { error: 'Error deleting assignment' };
    }
  };

  const updateAssignmentStatus = async (id: string, status: 'active' | 'completed' | 'cancelled' | 'expired') => {
    try {
      const { error } = await supabase
        .from('course_assignments')
        .update({ status })
        .eq('id', id);

      if (error) {
        console.error('Error updating assignment status:', error);
        toast.error('Error al actualizar el estado');
        return { error: error.message };
      }

      await fetchAssignments();
      toast.success('Estado actualizado exitosamente');
      return { success: true };
    } catch (error) {
      console.error('Exception updating assignment status:', error);
      toast.error('Error al actualizar el estado');
      return { error: 'Error updating status' };
    }
  };

  return {
    assignments,
    loading,
    createAssignment,
    deleteAssignment,
    updateAssignmentStatus,
    syncAssignmentStatuses,
    refetch: fetchAssignments
  };
};
