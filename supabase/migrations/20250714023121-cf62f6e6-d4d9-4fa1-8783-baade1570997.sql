
-- First, let's update the existing update_expired_assignments function to be more careful
-- and not override completed assignments
CREATE OR REPLACE FUNCTION public.update_expired_assignments()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Only update assignments that are active and expired, but not completed
    UPDATE public.course_assignments
    SET status = 'expired', updated_at = NOW()
    WHERE status = 'active' 
    AND expires_at IS NOT NULL 
    AND expires_at < NOW()
    AND course_id NOT IN (
        -- Exclude courses that have been completed by this student
        SELECT DISTINCT cc.course_id 
        FROM public.course_completions cc 
        WHERE cc.student_id = course_assignments.student_id
    );
END;
$$;

-- Create a new function to sync assignment statuses with course completions
CREATE OR REPLACE FUNCTION public.sync_assignment_statuses()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Mark assignments as completed when course completion exists
    UPDATE public.course_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE status IN ('active', 'expired')
    AND EXISTS (
        SELECT 1 
        FROM public.course_completions cc 
        WHERE cc.student_id = course_assignments.student_id
        AND cc.course_id = course_assignments.course_id
    );
    
    -- Mark assignments as expired only if no completion exists and past expiry
    UPDATE public.course_assignments
    SET status = 'expired', updated_at = NOW()
    WHERE status = 'active'
    AND expires_at IS NOT NULL 
    AND expires_at < NOW()
    AND NOT EXISTS (
        SELECT 1 
        FROM public.course_completions cc 
        WHERE cc.student_id = course_assignments.student_id
        AND cc.course_id = course_assignments.course_id
    );
END;
$$;

-- Create a trigger function that automatically updates assignment status when a course is completed
CREATE OR REPLACE FUNCTION public.handle_course_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Update the corresponding assignment to completed status
    UPDATE public.course_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE student_id = NEW.student_id
    AND course_id = NEW.course_id
    AND status IN ('active', 'expired');
    
    RETURN NEW;
END;
$$;

-- Create the trigger to automatically sync assignment status on course completion
DROP TRIGGER IF EXISTS on_course_completion ON public.course_completions;
CREATE TRIGGER on_course_completion
    AFTER INSERT ON public.course_completions
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_course_completion();
