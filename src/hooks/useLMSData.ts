
import { useUsers } from '@/hooks/useUsers';
import { useCourses } from '@/hooks/useCourses';
import { useAssignments } from '@/hooks/useAssignments';
import { useExamResults } from '@/hooks/useExamResults';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useNotifications } from '@/hooks/useNotifications';
import { useCourseCompletions } from '@/hooks/useCourseCompletions';
import { useDataInitialization } from '@/hooks/useDataInitialization';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { useCourseAssignmentOperations } from '@/hooks/useCourseAssignmentOperations';

export const useLMSData = () => {
  const userHooks = useUsers();
  const courseHooks = useCourses();
  const assignmentHooks = useAssignments();
  const examResultHooks = useExamResults();
  const currentUserHooks = useCurrentUser();
  const notificationHooks = useNotifications();
  const courseCompletionHooks = useCourseCompletions();

  // Initialize data from localStorage or demo data
  useDataInitialization({
    setUsers: userHooks.setUsers,
    setCourses: courseHooks.setCourses,
    setAssignments: assignmentHooks.setAssignments,
    setExamResults: examResultHooks.setExamResults,
    setCurrentUser: currentUserHooks.setCurrentUser,
    setNotifications: notificationHooks.setNotifications,
    setCourseCompletions: courseCompletionHooks.setCourseCompletions,
  });

  // Handle data persistence to localStorage
  useDataPersistence({
    users: userHooks.users,
    courses: courseHooks.courses,
    assignments: assignmentHooks.assignments,
    examResults: examResultHooks.examResults,
    currentUser: currentUserHooks.currentUser,
    notifications: notificationHooks.notifications,
    courseCompletions: courseCompletionHooks.courseCompletions,
  });

  // Handle course assignment operations
  const { assignCourse, unassignCourse } = useCourseAssignmentOperations({
    users: userHooks.users,
    courses: courseHooks.courses,
    assignCourse: async (courseId: string, studentId: string, expiresAt?: Date) => {
      await userHooks.assignCourse(courseId, studentId, expiresAt);
      await courseHooks.assignCourse(courseId, studentId, expiresAt);
    },
    unassignCourse: async (courseId: string, studentId: string) => {
      await userHooks.unassignCourse(courseId, studentId);
      await courseHooks.unassignCourse(courseId, studentId);
    },
    setAssignments: assignmentHooks.setAssignments,
    clearAllCourseProgress: assignmentHooks.clearAllCourseProgress,
  });

  return {
    ...userHooks,
    ...courseHooks,
    ...assignmentHooks,
    ...examResultHooks,
    ...currentUserHooks,
    ...notificationHooks,
    ...courseCompletionHooks,
    assignCourse,
    unassignCourse,
    switchUserRole: userHooks.switchUserRole,
  };
};
