
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

/**
 * OPTIMIZED: Enhanced light course hook for list views
 * 
 * Fetches course metadata + assignments (for visibility logic)
 * WITHOUT modules, lessons, exams (the heavy content)
 * 
 * Size: ~100KB vs ~5MB for full courses
 */
export interface LightCourseEnhanced {
    id: string;
    title: string;
    description: string;
    instructor_id: string;
    instructor_name: string;
    thumbnail: string | null;
    cover_image: string | null;
    category: string | null;
    duration: string | null;
    published: boolean;
    passing_grade: number;
    created_at: string;
    // For visibility/access logic
    students: string[]; // Derived from assignments
}

export const useSupabaseCoursesEnhanced = () => {
    const { isAuthenticated } = useAuth();
    const [courses, setCourses] = useState<LightCourseEnhanced[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchCourses = async () => {
        if (!isAuthenticated) {
            setCourses([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            console.log('📦 Fetching ENHANCED LIGHT courses (no modules/lessons)...');

            // Fetch courses with instructor and assignments (but NOT modules/lessons)
            const { data, error } = await supabase
                .from('courses')
                .select(`
          id,
          title,
          description,
          instructor_id,
          thumbnail,
          cover_image,
          category,
          duration,
          published,
          passing_grade,
          created_at,
          instructor:profiles!courses_instructor_id_fkey(name),
          assignments:course_assignments!course_assignments_course_id_fkey(
            student_id,
            status
          )
        `)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching enhanced light courses:', error);
                toast.error('Error al cargar los cursos');
                return;
            }

            // Transform to enhanced light format
            const enhancedCourses: LightCourseEnhanced[] = (data || []).map(course => ({
                id: course.id,
                title: course.title,
                description: course.description || '',
                instructor_id: course.instructor_id,
                instructor_name: course.instructor?.name || 'Instructor desconocido',
                thumbnail: course.thumbnail,
                cover_image: course.cover_image,
                category: course.category,
                duration: course.duration,
                published: course.published || false,
                passing_grade: course.passing_grade || 70,
                created_at: course.created_at,
                // Extract enrolled student IDs from active/completed assignments
                students: (course.assignments || [])
                    .filter((a: any) => a.status === 'active' || a.status === 'completed')
                    .map((a: any) => a.student_id)
            }));

            console.log(`✅ Fetched ${enhancedCourses.length} enhanced light courses`);
            setCourses(enhancedCourses);
        } catch (error) {
            console.error('Error fetching enhanced light courses:', error);
            toast.error('Error al cargar los cursos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, [isAuthenticated]);

    return {
        courses,
        loading,
        refetch: fetchCourses
    };
};
