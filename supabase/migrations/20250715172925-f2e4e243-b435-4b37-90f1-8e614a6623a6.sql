-- Fix is_enrolled_in_course function to allow access to completed courses until expiration
-- and give unconditional access to admins
CREATE OR REPLACE FUNCTION public.is_enrolled_in_course(course_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
AS $function$
BEGIN
    -- PRIORITY 1: Admins have unconditional access to all courses
    IF public.is_admin() THEN
        RETURN true;
    END IF;
    
    -- PRIORITY 2: Check if user has assignment (active OR completed but not expired)
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.course_assignments 
        WHERE course_id = course_uuid 
        AND student_id = auth.uid()
        AND (
            status = 'active' OR 
            (status = 'completed' AND (expires_at IS NULL OR expires_at >= NOW()))
        )
    );
END;
$function$;

-- Fix should_allow_course_access function to give admins unconditional access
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