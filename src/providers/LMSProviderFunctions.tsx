
import type { User, Course, Assignment, ExamResult, Notification as LMSNotification, CourseCompletion } from '@/contexts/types';
import { createUserFunctions } from './functions/userFunctions';
import { createCourseFunctions } from './functions/courseFunctions';
import { createAssignmentFunctions } from './functions/assignmentFunctions';
import { createExamFunctions } from './functions/examFunctions';
import { createNotificationFunctions } from './functions/notificationFunctions';
import { createCourseCompletionFunctions } from './functions/courseCompletionFunctions';

// Refactored helper functions for LMSProvider
export const createLMSProviderFunctions = (
  users: User[],
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
  courses: Course[],
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>,
  assignments: Assignment[],
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>,
  examResults: ExamResult[],
  setExamResults: React.Dispatch<React.SetStateAction<ExamResult[]>>,
  notifications: LMSNotification[],
  courseCompletions: CourseCompletion[],
  setCourseCompletions: React.Dispatch<React.SetStateAction<CourseCompletion[]>>,
  // Supabase operations
  supabaseOperations?: {
    createAssignment?: (data: any) => Promise<any>;
    deleteAssignment?: (id: string) => Promise<any>;
    refetchAssignments?: () => Promise<void>;
  },
  // Supabase notification operations
  notificationOperations?: {
    markAsRead: (id: string) => Promise<any>;
    hideNotification: (id: string) => Promise<any>;
    addNotification: (notification: any) => Promise<any>;
    getUserNotifications: (userId: string) => LMSNotification[];
    getUnreadCount: (userId: string) => number;
  }
) => {
  // Create function groups
  const userFunctions = createUserFunctions(users, setUsers);
  const courseFunctions = createCourseFunctions(courses, setCourses);
  const assignmentFunctions = createAssignmentFunctions(
    assignments, setAssignments, users, courses, setCourses, setUsers, supabaseOperations
  );
  const examFunctions = createExamFunctions(examResults, setExamResults);
  const notificationFunctions = createNotificationFunctions(notifications, notificationOperations);
  const courseCompletionFunctions = createCourseCompletionFunctions(
    courseCompletions, setCourseCompletions, courses, users
  );

  return {
    ...userFunctions,
    ...courseFunctions,
    ...assignmentFunctions,
    ...examFunctions,
    ...notificationFunctions,
    ...courseCompletionFunctions,
  };
};
