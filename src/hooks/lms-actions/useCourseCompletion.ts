
import { User, Course, LMSNotification, CourseCompletion, Assignment } from '@/contexts/LMSContext';
import { useSupabaseCourseCompletions } from '@/hooks/supabase/useSupabaseCourseCompletions';

interface UseCourseCompletionProps {
  users: User[];
  courses: Course[];
  addNotification: (notification: Omit<LMSNotification, 'id'>) => void;
  addCourseCompletion: (completionData: Omit<CourseCompletion, 'id'>) => CourseCompletion;
  setAssignments: (assignments: Assignment[]) => void;
  assignments: Assignment[];
}

export const useCourseCompletion = ({
  users,
  courses,
  addNotification,
  addCourseCompletion,
  setAssignments,
  assignments,
}: UseCourseCompletionProps) => {
  
  const { createCompletion } = useSupabaseCourseCompletions();
  
  const completeCourse = async (courseId: string, studentId: string, grade: number = 0) => {
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);
    const instructor = course ? users.find(u => u.id === course.instructor) : null;

    if (!course || !student) {
      console.error('Course or student not found');
      return;
    }

    console.log('🎯 Creating course completion in Supabase:', {
      courseId,
      studentId: studentId.substring(0, 8) + '...',
      grade,
      courseName: course.title
    });

    // Save to Supabase first
    const { data, error } = await createCompletion(studentId, courseId, grade);
    
    if (error) {
      console.error('❌ Error creating course completion in Supabase:', error);
      return;
    }

    console.log('✅ Course completion saved to Supabase successfully:', data);

    // Keep localStorage backup for compatibility
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    const completionData = {
      id: Date.now().toString(),
      courseId,
      studentId,
      studentName: student.name,
      courseName: course.title,
      instructorId: course.instructor,
      completedAt: new Date().toISOString(),
      grade: grade
    };

    localStorage.setItem(completionStorageKey, JSON.stringify(completionData));
    console.log('📦 Course completion stored in localStorage to preserve access');

    // Add to local context - this will trigger the UI updates
    const completion = addCourseCompletion({
      courseId,
      studentId,
      studentName: student.name,
      courseName: course.title,
      instructorId: course.instructor,
      completedAt: new Date(),
      grade: grade
    });

    console.log('🔄 Course completion added to local context for UI sync:', completion);

    // CRITICAL FIX: Update assignment status BUT preserve course access
    // Completed courses should remain accessible until assignment expiry
    const assignmentToUpdate = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      a.status === 'active'
    );
    
    if (assignmentToUpdate) {
      const updatedAssignments = assignments.map(a => 
        a.id === assignmentToUpdate.id 
          ? { ...a, status: 'completed' as const } 
          : a
      );
      setAssignments(updatedAssignments);
      
      console.log('✅ Assignment marked as completed - course remains accessible:', { 
        assignmentId: assignmentToUpdate.id,
        courseId, 
        studentId,
        grade,
        accessPreserved: true
      });
    }

    // NO PROGRESS CLEARING - Completed courses should remain accessible
    // The user should be able to review content until assignment expires

    if (instructor) {
      const isApproved = grade >= (course.passingGrade || 70);
      addNotification({
        recipientId: instructor.id,
        title: `Curso ${isApproved ? 'Aprobado' : 'Reprobado'}`,
        message: `${student.name} ha ${isApproved ? 'aprobado' : 'reprobado'} el curso "${course.title}" con ${grade}%`,
        type: isApproved ? 'success' : 'warning',
        read: false,
        createdAt: new Date(),
      });
    }

    return completion;
  };

  return { completeCourse };
};
