-- Create function to handle assignment status transitions
-- This ensures assignments transition from "completed" to "expired" when time expires
CREATE OR REPLACE FUNCTION public.update_expired_assignments()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Update assignments that are active and expired (not completed)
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
    
    -- CRITICAL: Also update assignments that are completed but time has expired
    -- This ensures the admin panel shows the correct status for reporting
    UPDATE public.course_assignments
    SET status = 'expired', updated_at = NOW()
    WHERE status = 'completed'
    AND expires_at IS NOT NULL 
    AND expires_at < NOW();
    
END;
$function$;

-- Create function to sync assignment statuses with course completions
CREATE OR REPLACE FUNCTION public.sync_assignment_statuses()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
    -- Mark assignments as completed when course completion exists
    -- But only if the assignment hasn't expired yet
    UPDATE public.course_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE status = 'active'
    AND NOT (expires_at IS NOT NULL AND expires_at < NOW())
    AND EXISTS (
        SELECT 1 
        FROM public.course_completions cc 
        WHERE cc.student_id = course_assignments.student_id
        AND cc.course_id = course_assignments.course_id
    );
    
    -- Then handle expired assignments (this will override completed ones that expired)
    PERFORM public.update_expired_assignments();
END;
$function$;