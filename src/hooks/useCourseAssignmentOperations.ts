
import { Assignment } from '@/contexts/types';
import { useProgressSync } from '@/hooks/useProgressSync';

interface CourseAssignmentHooks {
  users: any[];
  courses: any[];
  assignCourse: (courseId: string, studentId: string, expiresAt?: Date) => Promise<void>;
  unassignCourse: (courseId: string, studentId: string) => Promise<void>;
  setAssignments: (assignments: Assignment[] | ((prev: Assignment[]) => Assignment[])) => void;
  clearAllCourseProgress: (studentId: string, courseId: string) => void;
}

export const useCourseAssignmentOperations = (hooks: CourseAssignmentHooks) => {
  const { syncProgressFromSupabase } = useProgressSync();
  // ENHANCED: Assignment operation that differentiates between new assignments and reassignments
  const assignCourse = async (courseId: string, studentId: string, expiresAt?: Date) => {
    console.log('🔄 Starting course assignment operation:', { courseId, studentId });
    
    try {
      // IMPORTANT: The Supabase layer (useSupabaseAssignments) will handle the reassignment logic
      // and decide whether to use clear_student_course_data (for reassignments) or no clearing (for new assignments)
      console.log('🎯 Calling Supabase assignment (reassignment detection handled there)');
      
      // Call the enhanced assignCourse function (now with Supabase reassignment detection)
      await hooks.assignCourse(courseId, studentId, expiresAt);
      
      // Create assignment record for local context compatibility
      const course = hooks.courses.find(c => c.id === courseId);
      const student = hooks.users.find(u => u.id === studentId);
      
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
        
        // Update local assignments for immediate UI feedback
        hooks.setAssignments(prev => {
          const exists = prev.find(a => a.courseId === courseId && a.studentId === studentId);
          if (!exists) {
            return [...prev, assignment];
          }
          return prev;
        });
      }
      
      console.log('✅ Course assignment operation completed successfully');
      
      // Sync progress after assignment to ensure consistency
      setTimeout(async () => {
        await syncProgressFromSupabase(studentId, courseId, true);
      }, 2000);
    } catch (error) {
      console.error('❌ Course assignment operation failed:', error);
      throw error;
    }
  };

  // ENHANCED: Unassignment operation for cancellations (preserves completions)
  const unassignCourse = async (courseId: string, studentId: string) => {
    console.log('🔄 Starting course unassignment operation (CANCELLATION):', { courseId, studentId });
    
    try {
      // IMPORTANT: The Supabase layer will use clear_student_assignment_data to preserve completions
      console.log('🎯 Calling Supabase unassignment (completion preservation handled there)');
      
      // Call the enhanced unassignCourse function (now with Supabase completion preservation)
      await hooks.unassignCourse(courseId, studentId);
      
      // Remove assignment record from local context
      hooks.setAssignments(prev => 
        prev.filter(assignment => 
          !(assignment.courseId === courseId && assignment.studentId === studentId)
        )
      );
      
      console.log('✅ Course unassignment operation completed successfully (completions preserved)');
    } catch (error) {
      console.error('❌ Course unassignment operation failed:', error);
      throw error;
    }
  };

  return {
    assignCourse,
    unassignCourse,
  };
};
