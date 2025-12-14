
-- Create a new function that preserves completions but clears progress
CREATE OR REPLACE FUNCTION public.clear_student_course_progress_preserve_completions(student_uuid uuid, course_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Delete lesson progress (but preserve course completions)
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
    
    -- Delete course timers (reset time tracking)
    DELETE FROM public.course_timers 
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
    -- NOTE: We deliberately DO NOT delete course_completions here
    -- This preserves the completion record and grade
    
END;
$function$;

-- Update the existing clear_student_course_data function to add logging
CREATE OR REPLACE FUNCTION public.clear_student_course_data(student_uuid uuid, course_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Log the operation (for debugging)
    RAISE NOTICE 'Clearing ALL data for student % in course % (COMPLETE WIPE)', student_uuid, course_uuid;
    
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
    
    -- Delete course completions (COMPLETE WIPE)
    DELETE FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
    -- Delete course timers
    DELETE FROM public.course_timers 
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
END;
$function$;

-- Update the assignment deletion to use the preserve function instead of complete wipe
-- This way, when assignments expire/are cancelled, completions are preserved
CREATE OR REPLACE FUNCTION public.clear_student_assignment_data(student_uuid uuid, course_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Use the preserve completions function for assignment-related clearing
    -- This ensures that if a student completed a course but their assignment expired,
    -- their completion record is preserved
    PERFORM public.clear_student_course_progress_preserve_completions(student_uuid, course_uuid);
END;
$function$;
