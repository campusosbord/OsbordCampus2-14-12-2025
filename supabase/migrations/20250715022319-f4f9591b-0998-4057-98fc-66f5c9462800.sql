-- Fix course completion trigger to NOT interfere with course access
-- This prevents completed courses from becoming inaccessible

-- Drop existing problematic trigger
DROP TRIGGER IF EXISTS on_course_completion_sync ON public.course_completions;

-- Create improved trigger that preserves course accessibility
CREATE OR REPLACE FUNCTION public.handle_course_completion_improved()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Update assignment status to 'completed' but ensure it remains accessible
    -- Completed courses should ALWAYS be accessible regardless of expiration
    UPDATE public.course_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE student_id = NEW.student_id
    AND course_id = NEW.course_id
    AND status IN ('active', 'expired')
    AND NOT EXISTS (
        -- Prevent duplicate updates
        SELECT 1 FROM public.course_completions cc2 
        WHERE cc2.student_id = NEW.student_id 
        AND cc2.course_id = NEW.course_id 
        AND cc2.id != NEW.id
        AND cc2.completed_at > NOW() - INTERVAL '1 minute'
    );
    
    -- Log the completion for debugging
    RAISE NOTICE 'Course completion processed: student_id=%, course_id=%, grade=%', 
        NEW.student_id, NEW.course_id, NEW.final_grade;
    
    RETURN NEW;
END;
$$;

-- Create new improved trigger
CREATE TRIGGER on_course_completion_improved
    AFTER INSERT ON public.course_completions
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_course_completion_improved();

-- Create function to check if course access should be granted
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
    -- Check if course is completed
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ) INTO has_completion;
    
    -- If completed, ALWAYS allow access
    IF has_completion THEN
        RETURN true;
    END IF;
    
    -- Check assignment status
    SELECT 
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid),
        EXISTS(SELECT 1 FROM public.course_assignments 
               WHERE student_id = student_uuid AND course_id = course_uuid 
               AND status = 'expired' AND expires_at < NOW())
    INTO has_assignment, assignment_expired;
    
    -- If has assignment and not expired, allow access
    IF has_assignment AND NOT assignment_expired THEN
        RETURN true;
    END IF;
    
    -- Default: no access
    RETURN false;
END;
$function$;