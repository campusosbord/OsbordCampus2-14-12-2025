
-- Update the function to handle live classes in progress calculation
CREATE OR REPLACE FUNCTION public.get_student_course_progress_summary(student_uuid uuid, course_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
    result jsonb;
    lesson_count integer;
    completed_lesson_count integer;
    exam_count integer;
    completed_exam_count integer;
    live_class_count integer;
    has_completion boolean;
    completion_grade numeric;
    is_live_class_only_course boolean;
    progress_percentage numeric;
BEGIN
    -- Check if course is completed
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ), 
    COALESCE(final_grade, 0)
    INTO has_completion, completion_grade
    FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid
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
    
    -- Count completed exams by student
    SELECT COUNT(DISTINCT e.id)
    INTO completed_exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    LEFT JOIN public.exam_attempts ea ON e.id = ea.exam_id AND ea.student_id = student_uuid
    WHERE m.course_id = course_uuid
    AND ea.status = 'completed';
    
    -- Count live classes in the course
    SELECT COUNT(*)
    INTO live_class_count
    FROM public.live_classes lc
    WHERE lc.course_id = course_uuid;
    
    -- Determine if this is a live-class-only course
    is_live_class_only_course := (lesson_count = 0 AND exam_count = 0 AND live_class_count > 0);
    
    -- Calculate progress percentage based on course type
    IF is_live_class_only_course THEN
        -- For live-class-only courses: 100% if completed, 0% if not
        IF has_completion THEN
            progress_percentage := 100;
        ELSE
            progress_percentage := 0;
        END IF;
    ELSE
        -- For regular courses: use lesson and exam progress
        DECLARE
            total_items integer := lesson_count + exam_count;
            completed_items integer := completed_lesson_count + completed_exam_count;
        BEGIN
            IF total_items > 0 THEN
                progress_percentage := ROUND((completed_items::numeric / total_items::numeric) * 100, 2);
            ELSE
                progress_percentage := 0;
            END IF;
        END;
    END IF;
    
    -- Build result JSON
    result := jsonb_build_object(
        'hasCompletion', has_completion,
        'completionGrade', COALESCE(completion_grade, 0),
        'lessonCount', lesson_count,
        'completedLessonCount', completed_lesson_count,
        'examCount', exam_count,
        'completedExamCount', completed_exam_count,
        'liveClassCount', live_class_count,
        'isLiveClassOnlyCourse', is_live_class_only_course,
        'progressPercentage', progress_percentage
    );
    
    RETURN result;
END;
$function$;
