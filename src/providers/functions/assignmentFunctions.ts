
import type { Assignment, User, Course } from '@/contexts/types';

export const createAssignmentFunctions = (
  assignments: Assignment[],
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>,
  users: User[],
  courses: Course[],
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>,
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
  supabaseOperations?: {
    createAssignment?: (data: any) => Promise<any>;
    deleteAssignment?: (id: string) => Promise<any>;
    refetchAssignments?: () => Promise<void>;
  }
) => {
  const assignCourse = async (courseId: string, studentId: string, expiresAt?: Date) => {
    console.log('🎯 Starting course assignment with Supabase integration:', { courseId, studentId, expiresAt });
    
    // Check if assignment already exists to avoid duplicates
    const existingAssignment = assignments.find(
      a => a.courseId === courseId && a.studentId === studentId && a.status === 'active'
    );
    
    if (existingAssignment) {
      console.warn('Assignment already exists:', { courseId, studentId });
      return;
    }

    // Get course and student info for the assignment
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);
    
    if (!course || !student) {
      console.error('Course or student not found', { courseId, studentId });
      return;
    }

    try {
      // If Supabase operations are available, use them
      if (supabaseOperations?.createAssignment) {
        console.log('📡 Using Supabase to create assignment...');
        
        const assignmentData = {
          course_id: courseId,
          student_id: studentId,
          status: 'active',
          ...(expiresAt && { expires_at: expiresAt.toISOString() })
        };

        console.log('💾 Assignment data for Supabase:', assignmentData);
        
        const result = await supabaseOperations.createAssignment(assignmentData);
        
        if (result?.error) {
          console.error('❌ Supabase assignment creation failed:', result.error);
          throw new Error(result.error);
        }

        console.log('✅ Supabase assignment created successfully');

        // Refresh assignments from Supabase
        if (supabaseOperations.refetchAssignments) {
          await supabaseOperations.refetchAssignments();
        }
      } else {
        // Fallback to local state management
        console.log('📝 Using local state for assignment...');
        
        const newAssignment: Assignment = {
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

        setAssignments(prev => [...prev, newAssignment]);
      }

      // Update local state for UI consistency (regardless of Supabase usage)
      setCourses(prev => prev.map(course => 
        course.id === courseId 
          ? { ...course, students: [...course.students, studentId] }
          : course
      ));
      
      setUsers(prev => prev.map(user =>
        user.id === studentId
          ? { ...user, enrolledCourses: [...user.enrolledCourses, courseId] }
          : user
      ));

      console.log('✅ Course assignment completed successfully');
      
    } catch (error) {
      console.error('❌ Assignment creation failed:', error);
      throw error; // Re-throw to let the calling component handle it
    }
  };

  const unassignCourse = async (courseId: string, studentId: string) => {
    console.log('🗑️ Starting course unassignment with Supabase integration:', { courseId, studentId });
    
    try {
      // If Supabase operations are available, use them
      if (supabaseOperations?.deleteAssignment) {
        console.log('📡 Using Supabase to delete assignment...');
        
        // Find the assignment to delete
        const assignment = assignments.find(a => 
          a.courseId === courseId && a.studentId === studentId
        );
        
        if (assignment) {
          const result = await supabaseOperations.deleteAssignment(assignment.id);
          
          if (result?.error) {
            console.error('❌ Supabase assignment deletion failed:', result.error);
            throw new Error(result.error);
          }

          console.log('✅ Supabase assignment deleted successfully');

          // Refresh assignments from Supabase
          if (supabaseOperations.refetchAssignments) {
            await supabaseOperations.refetchAssignments();
          }
        }
      } else {
        // Fallback to local state management
        console.log('📝 Using local state for unassignment...');
        
        setAssignments(prev => 
          prev.filter(assignment => 
            !(assignment.courseId === courseId && assignment.studentId === studentId)
          )
        );
      }

      // Update local state for UI consistency (regardless of Supabase usage)
      setCourses(prev => prev.map(course => 
        course.id === courseId 
          ? { ...course, students: course.students.filter(id => id !== studentId) }
          : course
      ));
      
      setUsers(prev => prev.map(user =>
        user.id === studentId
          ? { ...user, enrolledCourses: user.enrolledCourses.filter(id => id !== courseId) }
          : user
      ));

      console.log('✅ Course unassignment completed successfully');
      
    } catch (error) {
      console.error('❌ Assignment deletion failed:', error);
      throw error; // Re-throw to let the calling component handle it
    }
  };

  const isAssignmentExpired = (courseId: string, studentId: string) => {
    const assignment = assignments.find(a => a.courseId === courseId && a.studentId === studentId);
    if (!assignment || !assignment.expiresAt) return false;
    return new Date() > assignment.expiresAt;
  };

  return {
    assignCourse,
    unassignCourse,
    isAssignmentExpired,
  };
};
