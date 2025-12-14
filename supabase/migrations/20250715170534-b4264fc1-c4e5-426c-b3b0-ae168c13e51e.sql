-- Update course access function to allow read-only access for completed courses until expiration
-- This allows users to access completed courses in read-only mode until assignment expires
CREATE OR REPLACE FUNCTION public.should_allow_course_access(student_uuid uuid, course_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
AS $function$
DECLARE
    has_completion boolean := false;
    has_assignment boolean := false;
    assignment_expired boolean := false;
    assignment_status text;
BEGIN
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
    
    -- PRIORITY 1: If assignment is expired, ALWAYS block access (no exceptions)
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