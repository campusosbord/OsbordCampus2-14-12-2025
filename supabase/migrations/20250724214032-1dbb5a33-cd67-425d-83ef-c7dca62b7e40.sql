-- Fix database function security by adding SET search_path = '' to all functions
-- This prevents search path injection attacks

-- 1. Fix update_exam_heartbeat function
CREATE OR REPLACE FUNCTION public.update_exam_heartbeat(attempt_id uuid, remaining_seconds integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    UPDATE public.exam_attempts
    SET 
        time_remaining = remaining_seconds,
        last_activity = NOW(),
        updated_at = NOW()
    WHERE id = attempt_id 
    AND status = 'in_progress'; -- Solo actualizar intentos en progreso
END;
$function$;

-- 2. Fix clear_student_course_data function
CREATE OR REPLACE FUNCTION public.clear_student_course_data(student_uuid uuid, course_uuid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

-- 3. Fix get_comprehensive_student_progress function
CREATE OR REPLACE FUNCTION public.get_comprehensive_student_progress(student_uuid uuid, course_uuid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

-- 4. Fix clear_student_course_progress_preserve_completions function
CREATE OR REPLACE FUNCTION public.clear_student_course_progress_preserve_completions(student_uuid uuid, course_uuid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

-- 5. Fix clear_student_assignment_data function
CREATE OR REPLACE FUNCTION public.clear_student_assignment_data(student_uuid uuid, course_uuid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    -- Use the preserve completions function for assignment-related clearing
    -- This ensures that if a student completed a course but their assignment expired,
    -- their completion record is preserved
    PERFORM public.clear_student_course_progress_preserve_completions(student_uuid, course_uuid);
END;
$function$;

-- 6. Fix should_allow_course_access function
CREATE OR REPLACE FUNCTION public.should_allow_course_access(student_uuid uuid, course_uuid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    has_completion boolean := false;
    has_assignment boolean := false;
    assignment_expired boolean := false;
    assignment_status text;
    is_admin_user boolean := false;
BEGIN
    -- PRIORITY 0: Check if current user is admin (unconditional access for admins)
    SELECT public.is_admin() INTO is_admin_user;
    IF is_admin_user THEN
        RETURN true;
    END IF;
    
    -- Check assignment status and expiration
    SELECT 
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid),
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid 
               AND expires_at IS NOT NULL AND expires_at < NOW()),
        status
    INTO has_assignment, assignment_expired, assignment_status
    FROM public.course_assignments
    WHERE student_id = student_uuid AND course_id = course_uuid
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Check if course is completed
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ) INTO has_completion;
    
    -- PRIORITY 1: If assignment is expired, block access (except for admins)
    IF assignment_expired THEN
        RETURN false;
    END IF;
    
    -- PRIORITY 2: If course is completed and assignment not expired, allow access (read-only)
    IF has_completion AND NOT assignment_expired THEN
        RETURN true;
    END IF;
    
    -- PRIORITY 3: If has active assignment and not expired, allow access
    IF has_assignment AND NOT assignment_expired THEN
        RETURN true;
    END IF;
    
    -- Default: no access
    RETURN false;
END;
$function$;