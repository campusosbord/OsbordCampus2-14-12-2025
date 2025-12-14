
import { User, Course, Assignment, LMSNotification, CourseCompletion } from '@/contexts/LMSContext';
import { useCourseCompletion } from './lms-actions/useCourseCompletion';
import { useCourseAssignments } from './lms-actions/useCourseAssignments';
import { useProgressCleaner } from './lms-actions/useProgressCleaner';

interface UseLMSActionsProps {
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  currentUser: User | null;
  setUsers: (users: User[]) => void;
  setCourses: (courses: Course[]) => void;
  setAssignments: (assignments: Assignment[]) => void;
  setCurrentUser: (user: User | null) => void;
  updateUser: (id: string, userData: Partial<User>) => User | undefined;
  deleteUser: (id: string) => void;
  deleteCourse: (id: string) => void;
  assignCourseBase: (courseId: string, studentId: string, expiresAt?: Date) => void;
  unassignCourseBase: (courseId: string, studentId: string) => void;
  switchUserRoleBase: (userId: string) => void;
  addNotification: (notification: Omit<LMSNotification, 'id'>) => void;
  addCourseCompletion: (completionData: Omit<CourseCompletion, 'id'>) => CourseCompletion;
}

export const useLMSActions = (props: UseLMSActionsProps) => {
  const { clearAllCourseProgress } = useProgressCleaner();
  
  const { completeCourse } = useCourseCompletion({
    users: props.users,
    courses: props.courses,
    assignments: props.assignments,
    setAssignments: props.setAssignments,
    addNotification: props.addNotification,
    addCourseCompletion: props.addCourseCompletion,
  });

  const { assignCourse, unassignCourse } = useCourseAssignments({
    users: props.users,
    courses: props.courses,
    assignCourseBase: props.assignCourseBase,
    unassignCourseBase: props.unassignCourseBase,
    addNotification: props.addNotification,
  });

  const updateUserWithCurrent = (id: string, userData: Partial<User>) => {
    const updatedUser = props.updateUser(id, userData);
    if (updatedUser && props.currentUser?.id === id) {
      props.setCurrentUser(updatedUser);
    }
    return updatedUser;
  };

  const deleteUserWithCleanup = (id: string, assignments: Assignment[]) => {
    const updatedAssignments = assignments.filter(assignment => assignment.studentId !== id);
    props.setAssignments(updatedAssignments);
    
    const updatedCourses = props.courses.map(course => ({
      ...course,
      students: course.students.filter(studentId => studentId !== id)
    }));
    props.setCourses(updatedCourses);
    
    props.deleteUser(id);
    
    if (props.currentUser?.id === id) {
      props.setCurrentUser(null);
    }
  };

  const deleteCourseWithCleanup = (id: string, assignments: Assignment[]) => {
    const updatedAssignments = assignments.filter(assignment => assignment.courseId !== id);
    props.setAssignments(updatedAssignments);
    props.deleteCourse(id);
  };

  const switchUserRole = (userId: string) => {
    props.switchUserRoleBase(userId);
    
    if (props.currentUser?.id === userId) {
      const updatedUser = props.users.find(u => u.id === userId);
      if (updatedUser) {
        props.setCurrentUser(updatedUser);
      }
    }
  };

  return {
    completeCourse,
    updateUserWithCurrent,
    deleteUserWithCleanup,
    deleteCourseWithCleanup,
    assignCourse,
    unassignCourse,
    switchUserRole,
    clearAllCourseProgress,
  };
};
