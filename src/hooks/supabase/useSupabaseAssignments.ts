import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SupabaseAssignment {
  id: string;
  course_id: string;
  student_id: string;
  student_email?: string; // NUEVO: Campo de email para identificación
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  assigned_at: string;
  expires_at?: string;
  duration_amount?: number;
  duration_unit?: string;
  created_at: string;
  updated_at: string;
  // Relations
  course?: {
    id: string;
    title: string;
    instructor_id: string;
    instructor?: { name: string };
  };
  student?: {
    id: string;
    name: string;
    email: string;
  };
}

// Interfaces para los tipos de retorno de las funciones de email
interface ReconnectionResult {
  total_orphaned: number;
  reconnected: number;
  remaining_orphaned: number;
  success: boolean;
}

interface ValidationResult {
  inconsistent_emails: number;
  missing_emails: number;
  is_consistent: boolean;
  total_assignments: number;
}

export const useSupabaseAssignments = () => {
  const { isAuthenticated } = useAuth();
  const [assignments, setAssignments] = useState<SupabaseAssignment[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAssignments = async () => {
    if (!isAuthenticated) {
      console.log('🔐 User not authenticated, clearing assignments');
      setAssignments([]);
      setLoading(false);
      return;
    }

    console.log('🔄 Starting to fetch assignments from Supabase...');
    setLoading(true);
    try {
      // First, sync assignment statuses with course completions
      const { error: syncError } = await supabase.rpc('sync_assignment_statuses');
      if (syncError) {
        console.warn('Warning syncing assignment statuses:', syncError);
      } else {
        console.log('✅ Assignment statuses synced successfully');
      }

      // Then, update any expired assignments
      const { error: updateError } = await supabase.rpc('update_expired_assignments');
      if (updateError) {
        console.warn('Warning updating expired assignments:', updateError);
      }

      const { data, error } = await supabase
        .from('course_assignments')
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching assignments:', error);
        toast.error('Error al cargar las asignaciones');
        return;
      }

      console.log('✅ Asignaciones cargadas desde Supabase:', data?.length || 0);
      console.log('📊 Assignment data with emails:', data?.map(a => ({ 
        id: a.id, 
        student_email: a.student_email,
        student_name: a.student?.name 
      })));
      setAssignments(data || []);
    } catch (error) {
      console.error('❌ Exception fetching assignments:', error);
      toast.error('Error al cargar las asignaciones');
    } finally {
      setLoading(false);
      console.log('🏁 Finished fetching assignments');
    }
  };

  // Auto-fetch assignments when component mounts or authentication changes
  useEffect(() => {
    console.log('🎯 useSupabaseAssignments useEffect triggered:', { isAuthenticated });
    fetchAssignments();
  }, [isAuthenticated]);

  const createAssignment = async (assignmentData: {
    course_id: string;
    student_id: string;
    expires_at?: string;
    duration_amount?: number;
    duration_unit?: string;
  }) => {
    try {
      console.log('📝 Creating assignment (with automatic email sync):', assignmentData);
      
      // ENHANCED: Check if this is a reassignment (student had this course before)
      const existingAssignments = assignments.filter(a => 
        a.course_id === assignmentData.course_id && 
        a.student_id === assignmentData.student_id
      );
      
      const isReassignment = existingAssignments.length > 0;
      
      if (isReassignment) {
        console.log('🔄 This is a REASSIGNMENT - will completely reset all progress including completions');
        
        // For reassignments, use clear_student_course_data to remove EVERYTHING including completions
        const { error: clearError } = await supabase.rpc('clear_student_course_data', {
          student_uuid: assignmentData.student_id,
          course_uuid: assignmentData.course_id
        });

        if (clearError) {
          console.error('❌ Error clearing course data for reassignment:', clearError);
          toast.error('Error al limpiar datos del curso para reasignación');
          return { error: clearError.message };
        } else {
          console.log('✅ Course data completely cleared for reassignment (including completions)');
        }
      } else {
        console.log('📝 This is a NEW assignment - email will be auto-synced by trigger');
      }

      // El trigger sync_assignment_email_trigger se encargará automáticamente de sincronizar el email
      const { data, error } = await supabase
        .from('course_assignments')
        .insert(assignmentData)
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .single();

      if (error) {
        console.error('❌ Error creating assignment:', error);
        if (error.code === '23505') { // Unique constraint violation
          toast.error('El estudiante ya tiene este curso asignado');
        } else {
          toast.error('Error al crear la asignación');
        }
        return { error: error.message };
      }

      console.log('✅ Assignment created successfully with email sync:', {
        id: data.id,
        student_email: data.student_email,
        student_name: data.student?.name
      });
      await fetchAssignments(); // Refresh assignments list
      toast.success(isReassignment ? 
        'Curso reasignado exitosamente (progreso completamente reiniciado)' : 
        'Asignación creada exitosamente'
      );
      return { data };
    } catch (error) {
      console.error('❌ Exception creating assignment:', error);
      toast.error('Error al crear la asignación');
      return { error: 'Error creating assignment' };
    }
  };

  const updateAssignment = async (id: string, updates: Partial<SupabaseAssignment>) => {
    try {
      console.log('📝 Updating assignment:', id, updates);
      const { data, error } = await supabase
        .from('course_assignments')
        .update(updates)
        .eq('id', id)
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .single();

      if (error) {
        console.error('❌ Error updating assignment:', error);
        toast.error('Error al actualizar la asignación');
        return { error: error.message };
      }

      console.log('✅ Assignment updated successfully:', data);
      await fetchAssignments(); // Refresh assignments list
      toast.success('Asignación actualizada exitosamente');
      return { data };
    } catch (error) {
      console.error('❌ Exception updating assignment:', error);
      toast.error('Error al actualizar la asignación');
      return { error: 'Error updating assignment' };
    }
  };

  const deleteAssignment = async (id: string) => {
    try {
      console.log('🗑️ Deleting assignment:', id);
      // Get assignment details before deletion to clear progress
      const assignment = assignments.find(a => a.id === id);
      if (assignment) {
        console.log('🧹 Clearing course progress before deleting assignment (PRESERVING COMPLETIONS):', {
          studentId: assignment.student_id,
          courseId: assignment.course_id
        });

        // For assignment deletion, use clear_student_assignment_data to preserve completions
        const { error: clearError } = await supabase.rpc('clear_student_assignment_data', {
          student_uuid: assignment.student_id,
          course_uuid: assignment.course_id
        });

        if (clearError) {
          console.error('❌ Error clearing course progress:', clearError);
          // Don't block deletion if clearing fails, but log it
        } else {
          console.log('✅ Course progress cleared successfully (completions preserved)');
        }
      }

      const { error } = await supabase
        .from('course_assignments')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('❌ Error deleting assignment:', error);
        toast.error('Error al eliminar la asignación');
        return { error: error.message };
      }

      console.log('✅ Assignment deleted successfully');
      await fetchAssignments(); // Refresh assignments list
      toast.success('Asignación eliminada exitosamente (progreso limpiado, completaciones preservadas)');
      return { success: true };
    } catch (error) {
      console.error('❌ Exception deleting assignment:', error);
      toast.error('Error al eliminar la asignación');
      return { error: 'Error deleting assignment' };
    }
  };

  const markAssignmentAsCompleted = async (courseId: string, studentId: string) => {
    try {
      console.log('🎯 Marking assignment as completed:', { courseId, studentId });
      
      // Find assignment for this course and student (active OR expired)
      const assignment = assignments.find(a => 
        a.course_id === courseId && 
        a.student_id === studentId && 
        (a.status === 'active' || a.status === 'expired')
      );

      if (!assignment) {
        console.log('⚠️ No active or expired assignment found to mark as completed');
        return { success: false, message: 'No active or expired assignment found' };
      }

      console.log('✅ Found assignment to complete:', assignment.id, 'Status:', assignment.status);

      const { data, error } = await supabase
        .from('course_assignments')
        .update({ status: 'completed' })
        .eq('id', assignment.id)
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .single();

      if (error) {
        console.error('❌ Error marking assignment as completed:', error);
        toast.error('Error al marcar la asignación como completada');
        return { error: error.message };
      }

      console.log('✅ Assignment marked as completed successfully:', data);
      await fetchAssignments(); // Refresh assignments list
      toast.success('Asignación marcada como completada');
      return { data, success: true };
    } catch (error) {
      console.error('❌ Exception marking assignment as completed:', error);
      toast.error('Error al marcar la asignación como completada');
      return { error: 'Error marking assignment as completed' };
    }
  };

  const cancelAssignment = async (id: string) => {
    try {
      console.log('❌ Cancelling assignment:', id);
      
      const assignment = assignments.find(a => a.id === id);
      if (!assignment) {
        console.log('⚠️ Assignment not found');
        return { error: 'Assignment not found' };
      }

      if (assignment.status === 'cancelled') {
        console.log('⚠️ Assignment already cancelled');
        toast.error('La asignación ya está cancelada');
        return { error: 'Assignment already cancelled' };
      }

      // For cancellation, clear progress but preserve completions using clear_student_assignment_data
      console.log('🧹 Clearing progress for cancelled assignment (preserving completions):', {
        studentId: assignment.student_id,
        courseId: assignment.course_id
      });

      const { error: clearError } = await supabase.rpc('clear_student_assignment_data', {
        student_uuid: assignment.student_id,
        course_uuid: assignment.course_id
      });

      if (clearError) {
        console.warn('⚠️ Warning clearing progress for cancelled assignment:', clearError);
      } else {
        console.log('✅ Progress cleared for cancelled assignment (completions preserved)');
      }

      const { data, error } = await supabase
        .from('course_assignments')
        .update({ status: 'cancelled' })
        .eq('id', id)
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .single();

      if (error) {
        console.error('❌ Error cancelling assignment:', error);
        toast.error('Error al cancelar la asignación');
        return { error: error.message };
      }

      console.log('✅ Assignment cancelled successfully:', data);
      await fetchAssignments(); // Refresh assignments list
      toast.success('Asignación cancelada exitosamente (completaciones preservadas)');
      return { data, success: true };
    } catch (error) {
      console.error('❌ Exception cancelling assignment:', error);
      toast.error('Error al cancelar la asignación');
      return { error: 'Error cancelling assignment' };
    }
  };

  const reactivateAssignment = async (id: string) => {
    try {
      console.log('🔄 Reactivating assignment:', id);
      
      const assignment = assignments.find(a => a.id === id);
      if (!assignment) {
        console.log('⚠️ Assignment not found');
        return { error: 'Assignment not found' };
      }

      if (assignment.status === 'active') {
        console.log('⚠️ Assignment already active');
        toast.error('La asignación ya está activa');
        return { error: 'Assignment already active' };
      }

      // Check if it should be expired based on expiration date
      const now = new Date();
      const shouldBeExpired = assignment.expires_at && new Date(assignment.expires_at) < now;
      const newStatus = shouldBeExpired ? 'expired' : 'active';

      const { data, error } = await supabase
        .from('course_assignments')
        .update({ status: newStatus })
        .eq('id', id)
        .select(`
          *,
          course:courses(
            id,
            title,
            instructor_id,
            instructor:profiles!courses_instructor_id_fkey(name)
          ),
          student:profiles!course_assignments_student_id_fkey(
            id,
            name,
            email
          )
        `)
        .single();

      if (error) {
        console.error('❌ Error reactivating assignment:', error);
        toast.error('Error al reactivar la asignación');
        return { error: error.message };
      }

      console.log('✅ Assignment reactivated successfully:', data);
      await fetchAssignments(); // Refresh assignments list
      toast.success(`Asignación ${newStatus === 'expired' ? 'reactivada como expirada' : 'reactivada exitosamente'}`);
      return { data, success: true };
    } catch (error) {
      console.error('❌ Exception reactivating assignment:', error);
      toast.error('Error al reactivar la asignación');
      return { error: 'Error reactivating assignment' };
    }
  };

  const getAssignmentsByStudent = (studentId: string) => {
    return assignments.filter(assignment => assignment.student_id === studentId);
  };

  const getAssignmentsByCourse = (courseId: string) => {
    return assignments.filter(assignment => assignment.course_id === courseId);
  };

  // MEJORADA: Función para reconectar asignaciones huérfanas por email
  const reconnectAssignmentsByEmail = async () => {
    try {
      console.log('🔗 Attempting to reconnect orphaned assignments by email...');
      
      const { data, error } = await supabase.rpc('reconnect_assignments_by_email');
      
      if (error) {
        console.error('❌ Error reconnecting assignments:', error);
        toast.error('Error al reconectar asignaciones por email');
        return { error: error.message };
      }
      
      // Tipar correctamente el resultado usando unknown como intermediario
      const result = data as unknown as ReconnectionResult;
      console.log('✅ Reconnection result:', result);
      
      if (result.reconnected > 0) {
        toast.success(`Reconectadas ${result.reconnected} asignaciones por email`);
        await fetchAssignments(); // Refresh assignments list
      } else if (result.total_orphaned === 0) {
        toast.info('No se encontraron asignaciones huérfanas');
      } else {
        toast.warning(`${result.remaining_orphaned} asignaciones no pudieron ser reconectadas`);
      }
      
      return { data: result, success: true };
    } catch (error) {
      console.error('❌ Exception reconnecting assignments:', error);
      toast.error('Error al reconectar asignaciones');
      return { error: 'Error reconnecting assignments' };
    }
  };

  // MEJORADA: Función para validar consistencia de emails
  const validateEmailConsistency = async () => {
    try {
      console.log('🔍 Validating email consistency...');
      
      const { data, error } = await supabase.rpc('validate_assignment_email_consistency');
      
      if (error) {
        console.error('❌ Error validating email consistency:', error);
        toast.error('Error al validar consistencia de emails');
        return { error: error.message };
      }
      
      // Tipar correctamente el resultado usando unknown como intermediario
      const result = data as unknown as ValidationResult;
      console.log('📊 Email consistency validation result:', result);
      
      if (result.is_consistent) {
        toast.success('Todos los emails están sincronizados correctamente');
      } else {
        toast.warning(`Encontradas inconsistencias: ${result.inconsistent_emails} emails desactualizados, ${result.missing_emails} emails faltantes`);
      }
      
      return { data: result, success: true };
    } catch (error) {
      console.error('❌ Exception validating email consistency:', error);
      toast.error('Error al validar consistencia');
      return { error: 'Error validating consistency' };
    }
  };

  // NUEVA: Función para sincronizar emails existentes
  const syncExistingEmails = async () => {
    try {
      console.log('📧 Syncing existing assignment emails...');
      
      const { data, error } = await supabase.rpc('sync_existing_assignment_emails');
      
      if (error) {
        console.error('❌ Error syncing existing emails:', error);
        toast.error('Error al sincronizar emails existentes');
        return { error: error.message };
      }
      
      console.log('✅ Assignment emails synced successfully');
      toast.success('Emails de asignaciones sincronizados correctamente');
      await fetchAssignments(); // Refresh assignments list
      
      return { success: true };
    } catch (error) {
      console.error('❌ Exception syncing existing emails:', error);
      toast.error('Error al sincronizar emails');
      return { error: 'Error syncing emails' };
    }
  };

  // MEJORADA: Función para buscar usuario por email
  const findStudentByEmail = async (email: string) => {
    try {
      console.log('🔍 Finding student by email:', email);
      
      const { data, error } = await supabase.rpc('find_student_by_email', {
        email_param: email
      });
      
      if (error) {
        console.error('❌ Error finding student by email:', error);
        return { error: error.message };
      }
      
      console.log('👤 Found student UUID:', data);
      return { data: data as string, success: true };
    } catch (error) {
      console.error('❌ Exception finding student by email:', error);
      return { error: 'Error finding student' };
    }
  };

  return {
    assignments,
    loading,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    markAssignmentAsCompleted,
    cancelAssignment,
    reactivateAssignment,
    getAssignmentsByStudent,
    getAssignmentsByCourse,
    // MEJORADAS funciones para gestión de emails
    reconnectAssignmentsByEmail,
    validateEmailConsistency,
    syncExistingEmails,
    findStudentByEmail,
    refetch: fetchAssignments
  };
};
