
import React, { useState, useEffect } from 'react';
import { LMSContext } from '@/contexts/LMSContext';
import { createDemoUsers, createDemoCourses } from '@/contexts/demoData';
import type { User, Course, Assignment, ExamResult, Notification as LMSNotification, CourseCompletion } from '@/contexts/types';

export const SimpleLMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [notifications, setNotifications] = useState<LMSNotification[]>([]);
  const [courseCompletions, setCourseCompletions] = useState<CourseCompletion[]>([]);

  // Initialize with demo data
  useEffect(() => {
    const demoUsers = createDemoUsers();
    const demoCourses = createDemoCourses();
    
    setUsers(demoUsers);
    setCurrentUser(demoUsers[0]); // Admin user
    setCourses(demoCourses);
    setAssignments([]);
    setExamResults([]);
    setNotifications([]);
    setCourseCompletions([]);
  }, []);

  // Basic functions
  const addUser = (user: Omit<User, 'id' | 'createdAt'>) => {
    const newUser: User = {
      ...user,
      id: Date.now().toString(),
      createdAt: new Date()
    };
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(user => user.id === id ? { ...user, ...updates } : user));
    return users.find(u => u.id === id);
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(user => user.id !== id));
  };

  const addCourse = (course: Omit<Course, 'id' | 'createdAt' | 'students'>) => {
    const newCourse: Course = {
      ...course,
      id: Date.now().toString(),
      createdAt: new Date(),
      students: []
    };
    setCourses(prev => [...prev, newCourse]);
  };

  const updateCourse = (id: string, updates: Partial<Course>) => {
    setCourses(prev => prev.map(course => course.id === id ? { ...course, ...updates } : course));
  };

  const deleteCourse = (id: string) => {
    setCourses(prev => prev.filter(course => course.id !== id));
  };

  const assignCourse = (courseId: string, studentId: string, expiresAt?: Date) => {
    // Simple implementation
    setCourses(prev => prev.map(course => 
      course.id === courseId 
        ? { ...course, students: [...course.students, studentId] }
        : course
    ));
  };

  const unassignCourse = (courseId: string, studentId: string) => {
    setCourses(prev => prev.map(course => 
      course.id === courseId 
        ? { ...course, students: course.students.filter(id => id !== studentId) }
        : course
    ));
  };

  const switchUserRole = (userId: string) => {
    // Simple implementation
  };

  const addExamResult = (result: Omit<ExamResult, 'id'>) => {
    const newResult: ExamResult = {
      ...result,
      id: Date.now().toString()
    };
    setExamResults(prev => [...prev, newResult]);
  };

  const getExamResults = (studentId: string, examId?: string) => {
    return examResults.filter(result => result.studentId === studentId && (!examId || result.examId === examId));
  };

  const addNotification = (notification: Omit<LMSNotification, 'id'>) => {
    const newNotification: LMSNotification = {
      ...notification,
      id: Date.now().toString()
    };
    setNotifications(prev => [...prev, newNotification]);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(notif => notif.id === id ? { ...notif, read: true } : notif));
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const getUserNotifications = (userId: string) => {
    return notifications.filter(notif => notif.recipientId === userId);
  };

  const getUnreadNotificationsCount = (userId: string) => {
    return notifications.filter(notif => notif.recipientId === userId && !notif.read).length;
  };

  const completeCourse = (courseId: string, studentId: string, grade?: number) => {
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);
    const instructor = users.find(u => u.id === course?.instructor);
    
    const completion: CourseCompletion = {
      id: Date.now().toString(),
      courseId,
      studentId,
      completedAt: new Date(),
      grade: grade || 0,
      studentName: student?.name || 'Unknown Student',
      courseName: course?.title || 'Unknown Course',
      instructorId: course?.instructor || ''
    };
    setCourseCompletions(prev => [...prev, completion]);
  };

  const getCourseCompletions = (instructorId?: string, includeHidden?: boolean) => {
    return courseCompletions;
  };

  const deleteCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.filter(comp => comp.id !== id));
  };

  const hideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.map(comp => comp.id === id ? { ...comp, hidden: true } : comp));
  };

  const unhideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.map(comp => comp.id === id ? { ...comp, hidden: false } : comp));
  };

  const isStudentCourseCompleted = (studentId: string, courseId: string) => {
    return courseCompletions.some(comp => comp.studentId === studentId && comp.courseId === courseId);
  };

  const getStudentCourseCompletion = (studentId: string, courseId: string) => {
    return courseCompletions.find(comp => comp.studentId === studentId && comp.courseId === courseId);
  };

  const isAssignmentExpired = (courseId: string, studentId: string) => {
    const assignment = assignments.find(a => a.courseId === courseId && a.studentId === studentId);
    if (!assignment || !assignment.expiresAt) return false;
    return new Date() > assignment.expiresAt;
  };

  const addCourseCompletion = (completionData: Omit<CourseCompletion, 'id'>) => {
    const newCompletion: CourseCompletion = {
      ...completionData,
      id: Date.now().toString(),
    };
    setCourseCompletions(prev => [...prev, newCompletion]);
    return newCompletion;
  };

  return (
    <LMSContext.Provider value={{
      currentUser,
      users,
      courses,
      assignments,
      examResults,
      notifications,
      courseCompletions,
      setCurrentUser,
      setAssignments,
      addUser,
      updateUser,
      deleteUser,
      addCourse,
      updateCourse,
      deleteCourse,
      assignCourse,
      unassignCourse,
      switchUserRole,
      addExamResult,
      getExamResults,
      addNotification,
      markNotificationAsRead,
      deleteNotification,
      getUserNotifications,
      getUnreadNotificationsCount,
      completeCourse,
      getCourseCompletions,
      deleteCourseCompletion,
      hideCourseCompletion,
      unhideCourseCompletion,
      isStudentCourseCompleted,
      getStudentCourseCompletion,
      isAssignmentExpired,
      addCourseCompletion,
    }}>
      {children}
    </LMSContext.Provider>
  );
};
