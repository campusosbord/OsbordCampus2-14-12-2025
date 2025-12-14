
-- Create the block_remaining_exam_attempts function
CREATE OR REPLACE FUNCTION public.block_remaining_exam_attempts(
    p_exam_id uuid,
    p_student_id uuid,
    p_reason text DEFAULT 'Perfect score achieved'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    -- Mark all future potential attempts as "used" by updating existing attempts
    -- or creating blocked attempt records to prevent further attempts
    
    -- First, get the current attempt count for this exam/student
    DECLARE
        current_attempts integer;
        max_attempts integer := 2; -- Default max attempts, can be made configurable
    BEGIN
        SELECT COUNT(*) INTO current_attempts
        FROM public.exam_attempts
        WHERE exam_id = p_exam_id AND student_id = p_student_id;
        
        -- Create "blocked" attempt records for remaining slots
        FOR i IN (current_attempts + 1)..max_attempts LOOP
            INSERT INTO public.exam_attempts (
                exam_id,
                student_id,
                attempt_number,
                status,
                started_at,
                completed_at,
                score,
                percentage,
                time_remaining
            ) VALUES (
                p_exam_id,
                p_student_id,
                i,
                'completed', -- Mark as completed to prevent use
                NOW(),
                NOW(),
                0,
                100, -- Perfect score that triggered this blocking
                0
            )
            ON CONFLICT (exam_id, student_id, attempt_number) DO NOTHING;
        END LOOP;
        
        -- Log the action
        RAISE NOTICE 'Blocked remaining attempts for exam % and student % due to: %', 
            p_exam_id, p_student_id, p_reason;
    END;
END;
$function$
