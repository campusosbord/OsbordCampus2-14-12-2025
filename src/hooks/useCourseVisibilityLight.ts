
import { useCallback } from 'react';
import { useSupabaseCoursesEnhanced, LightCourseEnhanced } from '@/hooks/supabase/useSupabaseCoursesEnhanced';
import { useSupabaseAssignments } from '@/hooks/supabase/useSupabaseAssignments';
import { useProfile } from '@/hooks/useProfile';

/**
 * OPTIMIZED: Lightweight course visibility hook
 * 
 * Uses the enhanced light hook instead of the heavy full courses hook.
 * This reduces bandwidth from ~5MB to ~100KB for list views.
 */
export const useCourseVisibilityLight = () => {
    const { profile } = useProfile();
    const { courses, loading: coursesLoading, refetch: refetchCourses } = useSupabaseCoursesEnhanced();
    const { assignments } = useSupabaseAssignments();

    const getVisibleCourses = useCallback(() => {
        if (!profile) return [];

        let visibleCourses: LightCourseEnhanced[] = [];

        switch (profile.role) {
            case 'admin':
                visibleCourses = courses;
                break;
            case 'instructor':
                // Instructors see courses they teach AND courses where they're enrolled
                visibleCourses = courses.filter(course =>
                    course.instructor_id === profile.id || // Their own courses
                    course.students.includes(profile.id) || // Enrolled as student
                    assignments.some(a =>
                        a.course_id === course.id &&
                        a.student_id === profile.id
                    )
                );
                break;
            case 'student':
                // Students see courses where they have assignments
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

        console.log('🚀 LIGHT Course visibility:', {
            userRole: profile.role,
            totalCourses: courses.length,
            visibleCount: visibleCourses.length
        });

        return visibleCourses;
    }, [profile, courses, assignments]);

    const isExpiredCourse = useCallback((courseId: string) => {
        if (!profile) return false;

        // Admin/Instructor of the course never have expired access
        if (profile.role === 'admin') return false;

        const course = courses.find(c => c.id === courseId);
        if (course && course.instructor_id === profile.id) return false;

        // Check for expired assignment
        const expiredAssignment = assignments.find(a =>
            a.course_id === courseId &&
            a.student_id === profile.id &&
            a.status === 'expired'
        );

        return !!expiredAssignment;
    }, [profile, assignments, courses]);

    const getAssignmentInfo = useCallback((courseId: string) => {
        if (!profile) return null;

        // Admin gets virtual active assignment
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

        // Instructor of the course gets virtual active assignment
        const course = courses.find(c => c.id === courseId);
        if (course && course.instructor_id === profile.id) {
            return {
                id: `instructor-${courseId}`,
                course_id: courseId,
                student_id: profile.id,
                status: 'active' as const,
                assigned_at: course.created_at,
                expires_at: null,
                duration_amount: null,
                duration_unit: null
            };
        }

        // Return actual assignment for students
        return assignments.find(a =>
            a.course_id === courseId &&
            a.student_id === profile.id
        ) || null;
    }, [profile, assignments, courses]);

    const isCourseInstructor = useCallback((courseId: string) => {
        if (!profile) return false;
        const course = courses.find(c => c.id === courseId);
        return course ? course.instructor_id === profile.id : false;
    }, [profile, courses]);

    return {
        courses,
        coursesLoading,
        refetchCourses,
        getVisibleCourses,
        isExpiredCourse,
        getAssignmentInfo,
        isCourseInstructor
    };
};
