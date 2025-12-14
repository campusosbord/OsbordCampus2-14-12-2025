
import { User, Course, Assignment, LMSNotification } from '@/contexts/LMSContext';
import { useProgressCleaner } from './useProgressCleaner';

interface UseCourseAssignmentsProps {
  users: User[];
  courses: Course[];
  assignCourseBase: (courseId: string, studentId: string, expiresAt?: Date) => void;
  unassignCourseBase: (courseId: string, studentId: string) => void;
  addNotification: (notification: Omit<LMSNotification, 'id'>) => void;
}

export const useCourseAssignments = ({
  users,
  courses,
  assignCourseBase,
  unassignCourseBase,
  addNotification,
}: UseCourseAssignmentsProps) => {
  const { clearProgressForReassignment, clearProgressButKeepCompletion } = useProgressCleaner();
  
  const assignCourse = (courseId: string, studentId: string, expiresAt?: Date) => {
    console.log('🔄 LMS Actions: Assigning course (REASSIGNMENT LOGIC):', { courseId, studentId });
    
    // For reassignments, we need to clear ALL progress including completion
    // This allows the student to start fresh
    clearProgressForReassignment(studentId, courseId);
    
    // Call the base assignment function
    assignCourseBase(courseId, studentId, expiresAt);
    
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);
    const instructor = course ? users.find(u => u.id === course.instructor) : null;
    
    if (course && student && instructor) {
      // Notification for instructor
      addNotification({
        recipientId: instructor.id,
        title: 'Estudiante asignado al curso',
        message: `${student.name} ha sido asignado al curso "${course.title}"`,
        type: 'info',
        read: false,
        createdAt: new Date(),
      });

      // Activity notification for admin dashboard
      addNotification({
        recipientId: 'admin', // Special recipient for admin activity
        title: 'Asignación de Curso',
        message: `${student.name} fue asignado a ${course.title}`,
        type: 'assignment_created',
        read: false,
        createdAt: new Date(),
      });
    }
  };

  const unassignCourse = (courseId: string, studentId: string) => {
    console.log('🔄 LMS Actions: Unassigning course (CANCELLATION LOGIC):', { courseId, studentId });
    
    // For cancellations, we preserve completions but clear progress
    // This allows access to completed courses until they naturally expire
    clearProgressButKeepCompletion(studentId, courseId);
    
    // Call the base unassignment function
    unassignCourseBase(courseId, studentId);
    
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
  };

  return { assignCourse, unassignCourse };
};
