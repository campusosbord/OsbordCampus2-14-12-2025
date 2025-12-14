
import React, { useEffect, useState } from 'react';
import { LMSContext } from '@/contexts/LMSContext';
import { useSupabaseLMS } from '@/contexts/SupabaseLMSContext';
import { createDemoUsers, createDemoCourses } from '@/contexts/demoData';
import { mapSupabaseCourseToLocal } from '@/hooks/supabase/useSupabaseCoursesTypes';
import { createLMSProviderFunctions } from './LMSProviderFunctions';
import { useGlobalAssignmentExpiry } from '@/hooks/useGlobalAssignmentExpiry';
import { useSupabaseNotifications } from '@/hooks/supabase/useSupabaseNotifications';
import { useAuth } from '@/contexts/AuthContext';
import type { User, Course, Assignment, ExamResult, Notification as LMSNotification, CourseCompletion } from '@/contexts/types';

export const LMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Get auth context to check for Supabase session
  const { isAuthenticated: authIsAuthenticated, loading: authLoading } = useAuth();

  // Get context safely with error handling
  let supabaseContext;
  try {
    supabaseContext = useSupabaseLMS();
  } catch (error) {
    console.warn('SupabaseLMS context not available, using fallback data');
    supabaseContext = null;
  }

  const {
    profile = null,
    isAuthenticated = false,
    user: supabaseUser = null,
    users: supabaseUsers = [],
    courses: supabaseCourses = [],
    assignments: supabaseAssignments = [],
    courseCompletions: supabaseCourseCompletions = [],
    // Supabase operations we need for assignments
    createAssignment,
    deleteAssignment,
    refetchAssignments = async () => {
      console.log('refetchAssignments not available in context');
    }
  } = supabaseContext || {};
  
  // Use Supabase notifications hook
  const {
    notifications: supabaseNotifications,
    fetchNotifications,
    markAsRead: markSupabaseNotificationAsRead,
    markAllAsRead: markAllSupabaseNotificationsAsRead,
    hideNotification: hideSupabaseNotification,
    addNotification: addSupabaseNotification,
    getUserNotifications: getSupabaseUserNotifications,
    getUnreadCount: getSupabaseUnreadCount,
  } = useSupabaseNotifications();

  // Local state for backward compatibility
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [courseCompletions, setCourseCompletions] = useState<CourseCompletion[]>([]);

  // Map Supabase notifications to local format
  const notifications: LMSNotification[] = supabaseNotifications.map(sn => ({
    id: sn.id,
    title: sn.title,
    message: sn.message,
    type: sn.type,
    recipientId: sn.recipientId,
    read: sn.read,
    createdAt: sn.createdAt,
    assignmentId: sn.assignmentId,
    courseCompletionId: sn.courseCompletionId,
  }));

  // Initialize global assignment expiry monitoring
  useGlobalAssignmentExpiry({
    assignments,
    setAssignments,
    checkInterval: 30000 // Check every 30 seconds
  });

  // Initialize with demo data ONLY if no Supabase session exists
  useEffect(() => {
    console.log('🔄 LMSProvider: Auth state changed', { 
      authIsAuthenticated, 
      authLoading, 
      isAuthenticated, 
      profile, 
      supabaseUser 
    });
    
    // If we're still loading auth, don't do anything yet
    if (authLoading) {
      console.log('⏳ LMSProvider: Auth still loading, waiting...');
      return;
    }
    
    if (authIsAuthenticated && isAuthenticated && profile) {
      // Map Supabase profile to local User format
      const mappedUser: User = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        enrolledCourses: [], // Initialize with empty array, will be populated from assignments
        createdAt: new Date(profile.created_at)
      };
      setCurrentUser(mappedUser);
      console.log('✅ LMSProvider: Set current user from Supabase profile', mappedUser);
      
      // Fetch notifications for the current user
      fetchNotifications(profile.id);
    } else if (!authIsAuthenticated && !authLoading) {
      // Only use demo data when there's NO Supabase session
      console.log('🎭 LMSProvider: No Supabase session, using demo data');
      const demoUsers = createDemoUsers();
      const demoCourses = createDemoCourses();
      
      setUsers(demoUsers);
      setCurrentUser(demoUsers[0]); // Admin user
      setCourses(demoCourses);
    } else {
      // Clear current user if we're in a transition state
      console.log('🔄 LMSProvider: In transition state, clearing current user');
      setCurrentUser(null);
    }
  }, [authIsAuthenticated, authLoading, isAuthenticated, profile, supabaseUser]);

  // Map Supabase users when available
  useEffect(() => {
    if (supabaseUsers && supabaseUsers.length > 0) {
      const mappedUsers: User[] = supabaseUsers.map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        enrolledCourses: [], // Initialize with empty array, will be populated from assignments
        createdAt: new Date(user.created_at)
      }));
      setUsers(mappedUsers);
      console.log('✅ LMSProvider: Mapped Supabase users', mappedUsers.length, 'users');
    }
  }, [supabaseUsers]);

  // Map Supabase courses when available
  useEffect(() => {
    if (supabaseCourses && supabaseCourses.length > 0) {
      const mappedCourses: Course[] = supabaseCourses.map(course => mapSupabaseCourseToLocal(course)).filter(Boolean) as Course[];
      setCourses(mappedCourses);
      console.log('✅ LMSProvider: Mapped Supabase courses', mappedCourses.length, 'courses');
    }
  }, [supabaseCourses]);

  // Map Supabase assignments when available - Enhanced logging
  useEffect(() => {
    console.log('🔄 LMSProvider: Processing assignments mapping', {
      supabaseAssignments: supabaseAssignments?.length || 0,
      supabaseUsers: supabaseUsers?.length || 0,
      supabaseCourses: supabaseCourses?.length || 0
    });

    if (supabaseAssignments && supabaseAssignments.length > 0 && supabaseUsers && supabaseCourses) {
      const mappedAssignments: Assignment[] = supabaseAssignments.map(assignment => {
        // Find the course and student information
        const course = supabaseCourses.find(c => c.id === assignment.course_id);
        const student = supabaseUsers.find(u => u.id === assignment.student_id);
        
        if (!course) {
          console.warn('⚠️ Course not found for assignment:', assignment.id, assignment.course_id);
        }
        if (!student) {
          console.warn('⚠️ Student not found for assignment:', assignment.id, assignment.student_id);
        }
        
        return {
          id: assignment.id,
          courseId: assignment.course_id,
          studentId: assignment.student_id,
          courseName: course?.title || 'Unknown Course',
          studentName: student?.name || 'Unknown Student',
          status: assignment.status as 'active' | 'completed' | 'cancelled' | 'expired',
          assignedAt: new Date(assignment.assigned_at),
          expiresAt: assignment.expires_at ? new Date(assignment.expires_at) : undefined
        };
      });
      setAssignments(mappedAssignments);
      console.log('✅ LMSProvider: Mapped Supabase assignments', mappedAssignments.length, 'assignments');
      console.log('📊 Assignment details:', mappedAssignments.map(a => ({ 
        id: a.id, 
        course: a.courseName, 
        student: a.studentName, 
        status: a.status 
      })));
    } else if (supabaseAssignments && supabaseAssignments.length === 0) {
      console.log('📭 LMSProvider: No assignments found in Supabase');
      setAssignments([]);
    }
  }, [supabaseAssignments, supabaseUsers, supabaseCourses]);

  // Map Supabase course completions when available
  useEffect(() => {
    if (supabaseCourseCompletions && supabaseCourseCompletions.length > 0 && supabaseUsers && supabaseCourses) {
      const mappedCompletions: CourseCompletion[] = supabaseCourseCompletions.map(completion => {
        const course = supabaseCourses.find(c => c.id === completion.course_id);
        const student = supabaseUsers.find(u => u.id === completion.student_id);
        
        return {
          id: completion.id,
          courseId: completion.course_id,
          studentId: completion.student_id,
          courseName: course?.title || 'Unknown Course',
          studentName: student?.name || 'Unknown Student',
          instructorId: course?.instructor_id || '',
          completedAt: new Date(completion.completed_at),
          grade: Number(completion.final_grade),
          hidden: completion.hidden || false
        };
      });
      setCourseCompletions(mappedCompletions);
      console.log('✅ LMSProvider: Mapped Supabase course completions', mappedCompletions.length, 'completions');
    }
  }, [supabaseCourseCompletions, supabaseUsers, supabaseCourses]);

  // Create Supabase operations object for the provider functions
  const supabaseOperations = isAuthenticated && createAssignment && deleteAssignment ? {
    createAssignment: async (data: any) => {
      console.log('🔧 LMSProvider: Calling Supabase createAssignment with:', data);
      const result = await createAssignment(data);
      console.log('🔧 LMSProvider: Supabase createAssignment result:', result);
      return result;
    },
    deleteAssignment: async (id: string) => {
      console.log('🔧 LMSProvider: Calling Supabase deleteAssignment with id:', id);
      const result = await deleteAssignment(id);
      console.log('🔧 LMSProvider: Supabase deleteAssignment result:', result);
      return result;
    },
    refetchAssignments: async () => {
      console.log('🔧 LMSProvider: Calling refetchAssignments');
      await refetchAssignments();
    }
  } : undefined;

  // Create notification operations object
  const notificationOperations = {
    markAsRead: markSupabaseNotificationAsRead,
    hideNotification: hideSupabaseNotification,
    addNotification: addSupabaseNotification,
    getUserNotifications: getSupabaseUserNotifications,
    getUnreadCount: getSupabaseUnreadCount,
  };

  // Create all the LMS functions with Supabase operations
  const lmsFunctions = createLMSProviderFunctions(
    users, setUsers,
    courses, setCourses,
    assignments, setAssignments,
    examResults, setExamResults,
    notifications,
    courseCompletions, setCourseCompletions,
    supabaseOperations,
    notificationOperations
  );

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
      ...lmsFunctions,
    }}>
      {children}
    </LMSContext.Provider>
  );
};
