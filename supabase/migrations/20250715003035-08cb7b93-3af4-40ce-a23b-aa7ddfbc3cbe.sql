-- Create an improved function to handle course progress summaries with better error handling
CREATE OR REPLACE FUNCTION public.get_comprehensive_student_progress(student_uuid uuid, course_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
    result jsonb;
    lesson_count integer := 0;
    completed_lesson_count integer := 0;
    exam_count integer := 0;
    completed_exam_count integer := 0;
    has_completion boolean := false;
    completion_grade numeric := 0;
    assignment_status text := 'not_started';
    assignment_expires_at timestamp with time zone;
    is_expired boolean := false;
BEGIN
    -- Get assignment status
    SELECT 
        status,
        expires_at,
        CASE WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN true ELSE false END
    INTO assignment_status, assignment_expires_at, is_expired
    FROM public.course_assignments
    WHERE student_id = student_uuid 
    AND course_id = course_uuid
    AND status IN ('active', 'completed', 'expired')
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Default assignment status if no assignment found
    IF assignment_status IS NULL THEN
        assignment_status := 'not_started';
    END IF;
    
    -- Check for course completion
    SELECT 
        EXISTS(SELECT 1 FROM public.course_completions WHERE student_id = student_uuid AND course_id = course_uuid),
        COALESCE(final_grade, 0)
    INTO has_completion, completion_grade
    FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid
    ORDER BY completed_at DESC
    LIMIT 1;
    
    -- Count lessons in the course
    SELECT COUNT(*)
    INTO lesson_count
    FROM public.lessons l
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid;
    
    -- Count completed lessons by student
    SELECT COUNT(*)
    INTO completed_lesson_count
    FROM public.lesson_progress lp
    JOIN public.lessons l ON lp.lesson_id = l.id
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid 
    AND lp.student_id = student_uuid 
    AND lp.completed = true;
    
    -- Count exams in the course
    SELECT COUNT(*)
    INTO exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    WHERE m.course_id = course_uuid;
    
    -- Count completed exams by student (best attempt per exam)
    SELECT COUNT(DISTINCT e.id)
    INTO completed_exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    LEFT JOIN public.exam_attempts ea ON e.id = ea.exam_id AND ea.student_id = student_uuid
    WHERE m.course_id = course_uuid
    AND ea.status = 'completed';
    
    -- Calculate overall progress percentage
    DECLARE
        total_items integer := lesson_count + exam_count;
        completed_items integer := completed_lesson_count + completed_exam_count;
        progress_percentage numeric := 0;
    BEGIN
        IF total_items > 0 THEN
            progress_percentage := ROUND((completed_items::numeric / total_items::numeric) * 100, 2);
        END IF;
        
        -- Build comprehensive result
        result := jsonb_build_object(
            'hasCompletion', has_completion,
            'completionGrade', completion_grade,
            'lessonCount', lesson_count,
            'completedLessonCount', completed_lesson_count,
            'examCount', exam_count,
            'completedExamCount', completed_exam_count,
            'totalItems', total_items,
            'completedItems', completed_items,
            'progressPercentage', progress_percentage,
            'assignmentStatus', assignment_status,
            'assignmentExpiresAt', assignment_expires_at,
            'isExpired', is_expired,
            'overallStatus', 
            CASE 
                WHEN has_completion THEN 'completed'
                WHEN assignment_status = 'expired' AND NOT has_completion THEN 'expired'
                WHEN progress_percentage > 0 THEN 'in_progress'
                ELSE 'not_started'
            END
        );
    END;
    
    RETURN result;
END;
$function$;