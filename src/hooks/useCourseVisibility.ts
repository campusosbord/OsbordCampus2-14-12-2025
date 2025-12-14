
import { useCallback } from 'react';
import { useSupabaseLMS } from '@/contexts/SupabaseLMSContext';
import { mapSupabaseCourseToLocal } from '@/hooks/supabase/useSupabaseCoursesTypes';

export const useCourseVisibility = () => {
  const {
    profile,
    courses: supabaseCourses,
    assignments
  } = useSupabaseLMS();

  // Map Supabase courses to local format for compatibility
  const courses = supabaseCourses.map(course => mapSupabaseCourseToLocal(course)).filter(Boolean);

  const getVisibleCourses = useCallback(() => {
    if (!profile) return [];

    let visibleCourses = [];

    switch (profile.role) {
      case 'admin':
        visibleCourses = courses;
        break;
      case 'instructor':
        // Instructors see courses they teach AND courses where they're enrolled as students
        visibleCourses = courses.filter(course =>
          course.instructor === profile.id ||
          course.students.includes(profile.id) ||
          assignments.some(a =>
            a.course_id === course.id &&
            a.student_id === profile.id
          )
        );
        break;
      case 'student':
        // Students see courses where they have assignments OR completions
        visibleCourses = courses.filter(course =>
          course.students.includes(profile.id) ||
          assignments.some(a =>
            a.course_id === course.id &&
            a.student_id === profile.id
          )
        );
        break;
      default:
        visibleCourses = [];
    }

    return visibleCourses;
  }, [profile, courses, assignments]);

  const isExpiredCourse = useCallback((courseId: string) => {
    if (!profile) return false;

    const supabaseCourse = supabaseCourses.find(c => c.id === courseId);

    // Admin users never have expired courses
    if (profile.role === 'admin') {
      return false;
    }

    // Course instructor never has expired access
    const isInstructorOfCourse = supabaseCourse && supabaseCourse.instructor_id === profile.id;
    if (isInstructorOfCourse) {
      return false;
    }

    // Double-check using profile role for instructors
    if (profile.role === 'instructor' && isInstructorOfCourse) {
      return false;
    }

    // Only check assignments for regular students
    const expiredAssignment = assignments.find(a =>
      a.course_id === courseId &&
      a.student_id === profile.id &&
      a.status === 'expired'
    );

    return !!expiredAssignment;
  }, [profile, assignments, supabaseCourses]);

  // Get assignment info with instructor ownership consideration
  const getAssignmentInfo = useCallback((courseId: string) => {
    if (!profile) return null;

    // Admin users get virtual active assignment
    if (profile.role === 'admin') {
      return {
        id: `admin-${courseId}`,
        course_id: courseId,
        student_id: profile.id,
        status: 'active' as const,
        assigned_at: new Date().toISOString(),
        expires_at: null,
        duration_amount: null,
        duration_unit: null
      };
    }

    // Check if user is the course instructor
    const supabaseCourse = supabaseCourses.find(c => c.id === courseId);
    const isInstructorOfCourse = supabaseCourse && supabaseCourse.instructor_id === profile.id;

    if (isInstructorOfCourse) {
      // Return a virtual assignment for instructors (always active)
      return {
        id: `instructor-${courseId}`,
        course_id: courseId,
        student_id: profile.id,
        status: 'active' as const,
        assigned_at: supabaseCourse.created_at || new Date().toISOString(),
        expires_at: null,
        duration_amount: null,
        duration_unit: null
      };
    }

    // Return actual assignment for students
    const assignment = assignments.find(a =>
      a.course_id === courseId &&
      a.student_id === profile.id
    );

    return assignment || null;
  }, [profile, assignments, supabaseCourses]);

  // Check if user is the instructor of a course
  const isCourseInstructor = useCallback((courseId: string) => {
    if (!profile) return false;

    const supabaseCourse = supabaseCourses.find(c => c.id === courseId);
    return !!(supabaseCourse && supabaseCourse.instructor_id === profile.id);
  }, [profile, supabaseCourses]);

  return {
    getVisibleCourses,
    isExpiredCourse,
    getAssignmentInfo,
    isCourseInstructor
  };
};
