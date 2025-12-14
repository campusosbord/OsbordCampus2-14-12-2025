
-- Create function to clean all student course data when unassigning
CREATE OR REPLACE FUNCTION public.clear_student_course_data(student_uuid uuid, course_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Delete lesson progress
    DELETE FROM public.lesson_progress 
    WHERE student_id = student_uuid 
    AND lesson_id IN (
        SELECT l.id FROM public.lessons l
        JOIN public.modules m ON l.module_id = m.id
        WHERE m.course_id = course_uuid
    );
    
    -- Delete exam answers first (due to foreign key constraints)
    DELETE FROM public.exam_answers 
    WHERE attempt_id IN (
        SELECT ea.id FROM public.exam_attempts ea
        JOIN public.exams e ON ea.exam_id = e.id
        JOIN public.modules m ON e.module_id = m.id
        WHERE ea.student_id = student_uuid AND m.course_id = course_uuid
    );
    
    -- Delete exam attempts
    DELETE FROM public.exam_attempts 
    WHERE student_id = student_uuid 
    AND exam_id IN (
        SELECT e.id FROM public.exams e
        JOIN public.modules m ON e.module_id = m.id
        WHERE m.course_id = course_uuid
    );
    
    -- Delete course completions
    DELETE FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
    -- Delete course timers
    DELETE FROM public.course_timers 
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
END;
$function$
