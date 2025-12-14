import { useCallback } from 'react';
import { User, Course, LMSNotification, Assignment } from '@/contexts/LMSContext';
import { useSupabaseAssignments } from '@/hooks/supabase/useSupabaseAssignments';
import { useProgressSync } from '@/hooks/useProgressSync';

interface UseEnhancedCourseAssignmentsProps {
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  setAssignments: (assignments: Assignment[] | ((prev: Assignment[]) => Assignment[])) => void;
  addNotification: (notification: Omit<LMSNotification, 'id'>) => void;
}

/**
 * Enhanced course assignment operations with proper progress management
 * Differentiates between reassignments (clear all) and cancellations (preserve completions)
 */
export const useEnhancedCourseAssignments = ({
  users,
  courses,
  assignments,
  setAssignments,
  addNotification,
}: UseEnhancedCourseAssignmentsProps) => {
  
  const supabaseAssignments = useSupabaseAssignments();
  const { syncProgressFromSupabase } = useProgressSync();

  // Enhanced assignment creation with reassignment detection
  const assignCourse = useCallback(async (courseId: string, studentId: string, expiresAt?: Date) => {
    console.log('🎯 Enhanced course assignment:', { courseId, studentId });
    
    try {
      // Convert Date to ISO string if provided
      const expiresAtString = expiresAt?.toISOString();
      
      // Use Supabase assignments which handles reassignment logic
      const result = await supabaseAssignments.createAssignment({
        course_id: courseId,
        student_id: studentId,
        expires_at: expiresAtString,
      });

      if (result.error) {
        console.error('❌ Assignment creation failed:', result.error);
        throw new Error(result.error);
      }

      console.log('✅ Assignment created successfully');

      // Update local assignments state for immediate UI feedback
      const course = courses.find(c => c.id === courseId);
      const student = users.find(u => u.id === studentId);
      
      if (course && student) {
        const assignment: Assignment = {
          id: Date.now().toString(),
          courseId,
          studentId,
          courseName: course.title,
          studentName: student.name,
          assignedAt: new Date(),
          status: 'active',
          expiresAt,
          duration: expiresAt ? Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : undefined,
        };
        
        setAssignments(prev => {
          const filtered = prev.filter(a => !(a.courseId === courseId && a.studentId === studentId));
          return [...filtered, assignment];
        });

        // Add notifications
        const instructor = course ? users.find(u => u.id === course.instructor) : null;
        
        if (instructor) {
          addNotification({
            recipientId: instructor.id,
            title: 'Estudiante asignado al curso',
            message: `${student.name} ha sido asignado al curso "${course.title}"`,
            type: 'info',
            read: false,
            createdAt: new Date(),
          });
        }

        addNotification({
          recipientId: 'admin',
          title: 'Asignación de Curso',
          message: `${student.name} fue asignado a ${course.title}`,
          type: 'assignment_created',
          read: false,
          createdAt: new Date(),
        });
      }

      // Sync progress after assignment to ensure consistency
      setTimeout(async () => {
        await syncProgressFromSupabase(studentId, courseId, true);
      }, 2000);

      return { success: true, data: result.data };
    } catch (error) {
      console.error('❌ Enhanced assignment failed:', error);
      throw error;
    }
  }, [supabaseAssignments, courses, users, setAssignments, addNotification, syncProgressFromSupabase]);

  // Enhanced unassignment with completion preservation
  const unassignCourse = useCallback(async (courseId: string, studentId: string) => {
    console.log('🎯 Enhanced course unassignment (preserving completions):', { courseId, studentId });
    
    try {
      // Find assignment ID for deletion
      const assignment = assignments.find(a => 
        a.courseId === courseId && a.studentId === studentId
      );

      if (!assignment) {
        console.warn('⚠️ No assignment found to unassign');
        return { success: false, error: 'Assignment not found' };
      }

      // Use Supabase assignments which preserves completions via clear_student_assignment_data
      const result = await supabaseAssignments.deleteAssignment(assignment.id);

      if (result.error) {
        console.error('❌ Assignment deletion failed:', result.error);
        throw new Error(result.error);
      }

      console.log('✅ Assignment deleted successfully (completions preserved)');

      // Update local assignments state
      setAssignments(prev => 
        prev.filter(a => !(a.courseId === courseId && a.studentId === studentId))
      );

      // Add notifications
      const course = courses.find(c => c.id === courseId);
      const student = users.find(u => u.id === studentId);
      const instructor = course ? users.find(u => u.id === course.instructor) : null;
      
      if (course && student && instructor) {
        addNotification({
          recipientId: instructor.id,
          title: 'Estudiante desasignado del curso',
          message: `${student.name} ha sido desasignado del curso "${course.title}"`,
          type: 'warning',
          read: false,
          createdAt: new Date(),
        });
      }

      return { success: true };
    } catch (error) {
      console.error('❌ Enhanced unassignment failed:', error);
      throw error;
    }
  }, [supabaseAssignments, assignments, setAssignments, courses, users, addNotification]);

  // Cancel assignment (preserves completions)
  const cancelAssignment = useCallback(async (assignmentId: string) => {
    console.log('🎯 Enhanced assignment cancellation (preserving completions):', assignmentId);
    
    try {
      const result = await supabaseAssignments.cancelAssignment(assignmentId);

      if (result.error) {
        console.error('❌ Assignment cancellation failed:', result.error);
        throw new Error(result.error);
      }

      console.log('✅ Assignment cancelled successfully (completions preserved)');

      // Refresh assignments
      await supabaseAssignments.refetch();

      return { success: true };
    } catch (error) {
      console.error('❌ Enhanced cancellation failed:', error);
      throw error;
    }
  }, [supabaseAssignments]);

  // Reactivate assignment
  const reactivateAssignment = useCallback(async (assignmentId: string) => {
    console.log('🎯 Enhanced assignment reactivation:', assignmentId);
    
    try {
      const result = await supabaseAssignments.reactivateAssignment(assignmentId);

      if (result.error) {
        console.error('❌ Assignment reactivation failed:', result.error);
        throw new Error(result.error);
      }

      console.log('✅ Assignment reactivated successfully');

      // Sync progress after reactivation
      const assignment = assignments.find(a => a.id === assignmentId);
      if (assignment) {
        setTimeout(async () => {
          await syncProgressFromSupabase(assignment.studentId, assignment.courseId, true);
        }, 1000);
      }

      return { success: true };
    } catch (error) {
      console.error('❌ Enhanced reactivation failed:', error);
      throw error;
    }
  }, [supabaseAssignments, assignments, syncProgressFromSupabase]);

  return {
    assignCourse,
    unassignCourse,
    cancelAssignment,
    reactivateAssignment,
  };
};