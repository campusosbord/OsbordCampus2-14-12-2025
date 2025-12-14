
import React, { createContext, useContext } from 'react';
import {
  UserRole,
  User,
  Course,
  Assignment,
  ExamResult,
  Lesson,
  Exam,
  ExamQuestion,
  Module,
  Notification as LMSNotification,
  CourseCompletion,
  LiveClass
} from './types';

// Re-export all types for components to use
export type {
  UserRole,
  User,
  Course,
  Assignment,
  ExamResult,
  Lesson,
  Exam,
  ExamQuestion,
  Module,
  Notification as LMSNotification,
  CourseCompletion,
  LiveClass
} from './types';

interface LMSContextType {
  currentUser: User | null;
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  examResults: ExamResult[];
  notifications: LMSNotification[];
  courseCompletions: CourseCompletion[];
  setCurrentUser: (user: User | null) => void;
  setAssignments: (assignments: Assignment[] | ((prev: Assignment[]) => Assignment[])) => void;
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => void;
  updateUser: (id: string, updates: Partial<User>) => User | undefined;
  deleteUser: (id: string) => void;
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'students'>) => void;
  updateCourse: (id: string, updates: Partial<Course>) => void;
  deleteCourse: (id: string) => void;
  assignCourse: (courseId: string, studentId: string, expiresAt?: Date) => void;
  unassignCourse: (courseId: string, studentId: string) => void;
  switchUserRole: (userId: string) => void;
  addExamResult: (result: Omit<ExamResult, 'id'>) => void;
  getExamResults: (studentId: string, examId?: string) => ExamResult[];
  addNotification: (notification: Omit<LMSNotification, 'id'>) => void;
  markNotificationAsRead: (id: string) => void;
  deleteNotification: (id: string) => void;
  getUserNotifications: (userId: string) => LMSNotification[];
  getUnreadNotificationsCount: (userId: string) => number;
  completeCourse: (courseId: string, studentId: string, grade?: number) => void;
  getCourseCompletions: (instructorId?: string, includeHidden?: boolean) => CourseCompletion[];
  deleteCourseCompletion: (id: string) => void;
  hideCourseCompletion: (id: string) => void;
  unhideCourseCompletion: (id: string) => void;
  isStudentCourseCompleted: (studentId: string, courseId: string) => boolean;
  getStudentCourseCompletion: (studentId: string, courseId: string) => CourseCompletion | undefined;
  isAssignmentExpired: (courseId: string, studentId: string) => boolean;
  addCourseCompletion: (completionData: Omit<CourseCompletion, 'id'>) => CourseCompletion;
}

export const LMSContext = createContext<LMSContextType | undefined>(undefined);

export const useLMS = () => {
  const context = useContext(LMSContext);
  if (!context) {
    throw new Error('useLMS must be used within an LMSProvider');
  }
  return context;
};
