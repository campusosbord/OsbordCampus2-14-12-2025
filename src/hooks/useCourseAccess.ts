
import { useMemo } from 'react';
import { useCourseVisibility } from './useCourseVisibility';
import { useSupabaseLMS } from '@/contexts/SupabaseLMSContext';
import { 
  shouldBlockCourseAccess, 
  getCourseDisplayStatus, 
  shouldShowReadOnlyMode,
  isCourseAccessible,
  type CourseAccessState 
} from '@/utils/courseAccessUtils';

export const useCourseAccess = (courseId: string) => {
  const { profile, courses } = useSupabaseLMS();
  const { isExpiredCourse, getAssignmentInfo, isCourseInstructor } = useCourseVisibility();

  const courseAccessState = useMemo((): CourseAccessState => {
    console.log('🔍 useCourseAccess: Starting access check', {
      courseId,
      profile: profile ? {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role
      } : null,
      coursesCount: courses.length
    });

    if (!profile) {
      console.log('❌ useCourseAccess: No profile found');
      return {
        isExpired: false,
        isCompleted: false,
        hasActiveAssignment: false,
        isAdmin: false,
        isInstructor: false
      };
    }

    // Find the specific course
    const course = courses.find(c => c.id === courseId);
    console.log('🔍 useCourseAccess: Course lookup result', {
      courseId,
      courseFound: !!course,
      courseName: course?.title || 'Unknown',
      courseInstructorId: course?.instructor_id || 'Unknown',
      currentUserId: profile.id
    });

    // ENHANCED: Multiple instructor verification methods
    const isInstructorOfThisCourse = course && course.instructor_id === profile.id;
    
    // ADDITIONAL CHECK: Verify using Supabase courses directly
    const supabaseCourse = courses.find(c => c.id === courseId);
    const isSupabaseInstructor = supabaseCourse && supabaseCourse.instructor_id === profile.id;
    
    // COMBINED CHECK: Any method confirms instructor status
    const isInstructorByAnyMethod = isInstructorOfThisCourse || isSupabaseInstructor;
    
    // DEFENSIVE CHECK: Role consistency
    const roleBasedInstructorCheck = profile.role === 'instructor' && isInstructorByAnyMethod;
    const adminOverride = profile.role === 'admin';
    
    console.log('👨‍🏫 useCourseAccess: Enhanced instructor verification', {
      courseId,
      courseInstructorId: course?.instructor_id,
      supabaseCourseInstructorId: supabaseCourse?.instructor_id,
      currentUserId: profile.id,
      userRole: profile.role,
      isInstructorOfThisCourse,
      isSupabaseInstructor,
      isInstructorByAnyMethod,
      roleBasedInstructorCheck,
      adminOverride,
      courseName: course?.title || supabaseCourse?.title
    });

    const assignment = getAssignmentInfo(courseId);
    const isExpired = isExpiredCourse(courseId);
    
    console.log('🔍 useCourseAccess: Assignment and expiry check', {
      courseId,
      userId: profile.id,
      userRole: profile.role,
      isInstructorOfThisCourse,
      assignment: assignment ? {
        status: assignment.status,
        expires_at: assignment.expires_at
      } : null,
      isExpired
    });
    
    // PRIORITY 0: Admin users always get full access
    if (adminOverride) {
      console.log('✅ useCourseAccess: ADMIN USER - granting full access (bypassing all restrictions)');
      return {
        isExpired: false,
        isCompleted: false,
        hasActiveAssignment: true,
        isAdmin: true,
        isInstructor: false, // Admin, not instructor
        completionGrade: undefined,
        passingGrade: 70
      };
    }
    
    // PRIORITY 1: For instructors of their own course, create a virtual "always active" state
    if (isInstructorByAnyMethod || roleBasedInstructorCheck) {
      console.log('✅ useCourseAccess: COURSE INSTRUCTOR - granting full access (course owner)', {
        courseId,
        instructorId: profile.id,
        courseName: course?.title,
        isDirectMatch: isInstructorByAnyMethod,
        isRoleBasedMatch: roleBasedInstructorCheck
      });
      
      return {
        isExpired: false, // Instructors never have expired access
        isCompleted: false, // Treat as ongoing for full access
        hasActiveAssignment: true, // Virtual active assignment
        isAdmin: false,
        isInstructor: true, // Key flag for instructor access
        completionGrade: undefined,
        passingGrade: 70
      };
    }

    return {
      isExpired,
      isCompleted: assignment?.status === 'completed',
      hasActiveAssignment: assignment?.status === 'active',
      isAdmin: profile.role === 'admin',
      isInstructor: false,
      completionGrade: undefined,
      passingGrade: 70
    };
  }, [profile, courseId, courses, getAssignmentInfo, isExpiredCourse, isCourseInstructor]);

  const shouldBlock = shouldBlockCourseAccess(courseAccessState);
  const displayStatus = getCourseDisplayStatus(courseAccessState);
  const isReadOnly = shouldShowReadOnlyMode(courseAccessState);
  const isAccessible = isCourseAccessible(courseAccessState);

  console.log('🎯 useCourseAccess: Final access decision', {
    courseId,
    shouldBlockAccess: shouldBlock,
    displayStatus: displayStatus.status,
    isReadOnlyMode: isReadOnly,
    isAccessible,
    isInstructorAccess: courseAccessState.isInstructor,
    isAdminAccess: courseAccessState.isAdmin
  });

  return {
    courseAccessState,
    shouldBlockAccess: shouldBlock,
    displayStatus,
    isReadOnlyMode: isReadOnly,
    isAccessible,
    isInstructorAccess: courseAccessState.isInstructor,
    isAdminAccess: courseAccessState.isAdmin
  };
};
