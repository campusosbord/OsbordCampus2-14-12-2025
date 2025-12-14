
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSupabaseCourses } from '@/hooks/supabase/useSupabaseCourses';
import { useSupabaseUsers } from '@/hooks/supabase/useSupabaseUsers';
import { useSupabaseAssignments } from '@/hooks/supabase/useSupabaseAssignments';
import { useSupabaseCourseCompletions } from '@/hooks/supabase/useSupabaseCourseCompletions';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useParallelDataLoader } from '@/hooks/useParallelDataLoader';

interface SupabaseLMSContextType {
  // Auth data
  user: any;
  loading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  
  // User data
  profile: any;
  users: any[];
  usersLoading: boolean;
  
  // Course data
  courses: any[];
  coursesLoading: boolean;
  
  // Assignment data
  assignments: any[];
  assignmentsLoading: boolean;
  
  // Course completion data
  courseCompletions: any[];
  courseCompletionsLoading: boolean;
  
  // Progressive loading state
  isInitialLoadComplete: boolean;
  isFullyLoaded: boolean;
  
  // User operations
  createUser: (userData: any) => Promise<any>;
  updateUser: (id: string, updates: any) => Promise<any>;
  deleteUser: (id: string) => Promise<any>;
  getUsersByRole: (role: 'admin' | 'instructor' | 'student') => any[];
  switchUserRole: (userId: string) => Promise<any>;
  
  // Course operations
  createCourse: (courseData: any) => Promise<any>;
  updateCourse: (id: string, updates: any) => Promise<any>;
  deleteCourse: (id: string) => Promise<any>;
  getCourseById: (id: string) => any;
  refetchCourses: () => Promise<void>;
  
  // Assignment operations
  createAssignment: (assignmentData: any) => Promise<any>;
  updateAssignment: (id: string, updates: any) => Promise<any>;
  deleteAssignment: (id: string) => Promise<any>;
  markAssignmentAsCompleted: (courseId: string, studentId: string) => Promise<any>;
  
  // Course completion operations
  isCourseCompleted: (studentId: string, courseId: string) => boolean;
  getCourseGrade: (studentId: string, courseId: string) => number | null;
  isCourseApproved: (studentId: string, courseId: string, passingGrade?: number) => boolean | null;
  createCourseCompletion: (studentId: string, courseId: string, finalGrade: number) => Promise<any>;
  refetchCourseCompletions: () => Promise<void>;
}

const SupabaseLMSContext = createContext<SupabaseLMSContextType | undefined>(undefined);

export const useSupabaseLMS = () => {
  const context = useContext(SupabaseLMSContext);
  if (!context) {
    throw new Error('useSupabaseLMS must be used within a SupabaseLMSProvider');
  }
  return context;
};

export const SupabaseLMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isAuthenticated, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { shouldLoadData, isInitialLoadComplete, isFullyLoaded } = useParallelDataLoader();

  // CRITICAL FIX: For instructors and admins, always load users 
  // This is essential for showing student assignments
  const shouldLoadUsers = profile?.role === 'admin' || profile?.role === 'instructor' || shouldLoadData('users');
  
  console.log('🔍 SupabaseLMSContext user loading logic:', {
    profileRole: profile?.role,
    shouldLoadDataUsers: shouldLoadData('users'),
    finalShouldLoadUsers: shouldLoadUsers,
    isAuthenticated,
    profileLoading
  });

  const { 
    users, 
    loading: usersLoading,
    createUser,
    updateUser,
    deleteUser,
    getUsersByRole,
    switchUserRole
  } = useSupabaseUsers(shouldLoadUsers);

  // Courses - with progressive loading
  const shouldLoadCourses = shouldLoadData('courses');
  const {
    courses,
    loading: coursesLoading,
    createCourse,
    updateCourse,
    deleteCourse,
    getCourseById,
    refetch: refetchCourses
  } = useSupabaseCourses();

  // Assignments - with progressive loading
  const shouldLoadAssignments = shouldLoadData('assignments');
  const {
    assignments,
    loading: assignmentsLoading,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    markAssignmentAsCompleted
  } = useSupabaseAssignments();

  // Course completions - with progressive loading
  const shouldLoadCompletions = shouldLoadData('completions');
  const {
    completions: courseCompletions,
    loading: courseCompletionsLoading,
    isCourseCompleted,
    getCourseGrade,
    isCourseApproved,
    createCompletion,
    refetch: refetchCourseCompletions
  } = useSupabaseCourseCompletions();

  // Debug logging for instructor user loading issue
  useEffect(() => {
    if (profile?.role === 'instructor') {
      console.log('🔍 Instructor users loading debug:', {
        profileRole: profile.role,
        shouldLoadUsers,
        usersLoading,
        usersCount: users.length,
        isAuthenticated,
        user: user?.email || 'no user'
      });
    }
  }, [profile?.role, shouldLoadUsers, usersLoading, users.length, isAuthenticated, user]);

  // Optimized debug logging - only log significant changes
  useEffect(() => {
    if (isInitialLoadComplete) {
      console.log('✅ SupabaseLMSContext: Initial load complete', {
        user: user?.email || 'no user',
        profile: profile?.name || 'no profile',
        isAuthenticated,
        dataCounts: {
          users: users.length,
          courses: courses.length,
          assignments: assignments.length,
          completions: courseCompletions.length
        }
      });
    }
  }, [isInitialLoadComplete, user, profile, isAuthenticated, users.length, courses.length, assignments.length, courseCompletions.length]);

  const contextValue: SupabaseLMSContextType = {
    // Auth data
    user,
    loading: loading || profileLoading,
    isAuthenticated,
    signOut,
    
    // User data
    profile,
    users,
    usersLoading: shouldLoadUsers ? usersLoading : false,
    
    // Course data
    courses,
    coursesLoading: shouldLoadCourses ? coursesLoading : false,
    
    // Assignment data
    assignments,
    assignmentsLoading: shouldLoadAssignments ? assignmentsLoading : false,
    
    // Course completion data
    courseCompletions,
    courseCompletionsLoading: shouldLoadCompletions ? courseCompletionsLoading : false,
    
    // Progressive loading state
    isInitialLoadComplete,
    isFullyLoaded,
    
    // User operations
    createUser,
    updateUser,
    deleteUser,
    getUsersByRole,
    switchUserRole,
    
    // Course operations
    createCourse,
    updateCourse,
    deleteCourse,
    getCourseById,
    refetchCourses,
    
    // Assignment operations
    createAssignment,
    updateAssignment,
    deleteAssignment,
    markAssignmentAsCompleted,
    
    // Course completion operations
    isCourseCompleted,
    getCourseGrade,
    isCourseApproved,
    createCourseCompletion: createCompletion,
    refetchCourseCompletions,
  };

  return (
    <SupabaseLMSContext.Provider value={contextValue}>
      {children}
    </SupabaseLMSContext.Provider>
  );
};
