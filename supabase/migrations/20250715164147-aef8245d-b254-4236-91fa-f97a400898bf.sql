-- Fix course access function to ALWAYS prioritize expiration over completion
-- This ensures that expired assignments block access regardless of completion status
CREATE OR REPLACE FUNCTION public.should_allow_course_access(student_uuid uuid, course_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
AS $function$
DECLARE
    has_completion boolean := false;
    has_assignment boolean := false;
    assignment_expired boolean := false;
BEGIN
    -- Check assignment status FIRST (expiration has priority)
    SELECT 
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid),
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid 
               AND status = 'expired' AND expires_at < NOW())
    INTO has_assignment, assignment_expired;
    
    -- CRITICAL: If assignment is expired, ALWAYS block access (no exceptions)
    IF assignment_expired THEN
        RETURN false;
    END IF;
    
    -- Check if course is completed (only relevant if not expired)
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ) INTO has_completion;
    
    -- If has assignment and not expired, allow access
    IF has_assignment AND NOT assignment_expired THEN
        RETURN true;
    END IF;
    
    -- If completed but no assignment, allow access
    IF has_completion THEN
        RETURN true;
    END IF;
    
    -- Default: no access
    RETURN false;
END;
$function$;