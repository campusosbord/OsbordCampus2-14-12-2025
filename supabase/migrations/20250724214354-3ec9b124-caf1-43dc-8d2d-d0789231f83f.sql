-- Fix the remaining database functions security by adding SET search_path = '' to the final functions
-- Part 3: Final functions

-- 13. Fix update_exam_last_activity function (trigger function)
CREATE OR REPLACE FUNCTION public.update_exam_last_activity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    NEW.last_activity = now();
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

-- 14. Fix calculate_remaining_time function
CREATE OR REPLACE FUNCTION public.calculate_remaining_time(attempt_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    attempt_record RECORD;
    elapsed_seconds integer;
    exam_duration_minutes integer;
    total_duration_seconds integer;
BEGIN
    -- Obtener información del intento y examen
    SELECT 
        ea.*,
        e.duration
    INTO attempt_record
    FROM public.exam_attempts ea
    JOIN public.exams e ON ea.exam_id = e.id
    WHERE ea.id = attempt_id;
    
    IF NOT FOUND THEN
        RETURN 0;
    END IF;
    
    -- CRÍTICO: Siempre usar time_remaining si existe (persistencia)
    -- Solo calcular desde started_at si es la primera vez
    IF attempt_record.time_remaining IS NOT NULL AND attempt_record.time_remaining >= 0 THEN
        RETURN attempt_record.time_remaining;
    END IF;
    
    -- Solo para intentos nuevos sin time_remaining guardado
    -- Extraer duración del examen en minutos
    exam_duration_minutes := COALESCE(
        CAST(regexp_replace(attempt_record.duration, '[^0-9]', '', 'g') AS integer),
        30
    );
    
    total_duration_seconds := exam_duration_minutes * 60;
    
    -- Calcular tiempo transcurrido desde el inicio SOLO si es nuevo
    elapsed_seconds := EXTRACT(EPOCH FROM (NOW() - attempt_record.started_at))::integer;
    
    -- Retornar tiempo restante inicial y guardarlo inmediatamente
    DECLARE
        initial_remaining integer := GREATEST(0, total_duration_seconds - elapsed_seconds);
    BEGIN
        -- Guardar el tiempo inicial calculado para futuras consultas
        UPDATE public.exam_attempts
        SET time_remaining = initial_remaining, last_activity = NOW()
        WHERE id = attempt_id;
        
        RETURN initial_remaining;
    END;
END;
$function$;

-- 15. Fix is_exam_attempt_expired function
CREATE OR REPLACE FUNCTION public.is_exam_attempt_expired(attempt_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    remaining_time integer;
    attempt_status text;
BEGIN
    -- Obtener time_remaining y status directamente
    SELECT time_remaining, status 
    INTO remaining_time, attempt_status
    FROM public.exam_attempts 
    WHERE id = attempt_id;
    
    -- Si no existe el intento, está expirado
    IF NOT FOUND THEN
        RETURN true;
    END IF;
    
    -- Si ya está completado, no está expirado
    IF attempt_status = 'completed' THEN
        RETURN false;
    END IF;
    
    -- Si time_remaining es NULL, calcular una vez
    IF remaining_time IS NULL THEN
        SELECT public.calculate_remaining_time(attempt_id) INTO remaining_time;
    END IF;
    
    RETURN remaining_time <= 0;
END;
$function$;

-- 16. Fix update_expired_assignments function
CREATE OR REPLACE FUNCTION public.update_expired_assignments()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

-- 17. Fix calculate_course_progress function
CREATE OR REPLACE FUNCTION public.calculate_course_progress(course_uuid uuid, student_uuid uuid)
 RETURNS numeric
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    total_lessons INTEGER;
    completed_lessons INTEGER;
    progress DECIMAL(5,2);
BEGIN
    -- Count total lessons in the course
    SELECT COUNT(*) INTO total_lessons
    FROM public.lessons l
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid;
    
    -- Count completed lessons by student
    SELECT COUNT(*) INTO completed_lessons
    FROM public.lesson_progress lp
    JOIN public.lessons l ON lp.lesson_id = l.id
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid 
    AND lp.student_id = student_uuid 
    AND lp.completed = true;
    
    -- Calculate progress percentage
    IF total_lessons = 0 THEN
        progress := 0;
    ELSE
        progress := (completed_lessons::DECIMAL / total_lessons::DECIMAL) * 100;
    END IF;
    
    RETURN progress;
END;
$function$;

-- 18. Fix get_current_user_role function
CREATE OR REPLACE FUNCTION public.get_current_user_role()
 RETURNS user_role
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$function$;

-- 19. Fix is_admin function
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    RETURN (SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid());
END;
$function$;

-- 20. Fix is_instructor function
CREATE OR REPLACE FUNCTION public.is_instructor()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    RETURN (SELECT role IN ('admin', 'instructor') FROM public.profiles WHERE id = auth.uid());
END;
$function$;

-- 21. Fix is_course_instructor function
CREATE OR REPLACE FUNCTION public.is_course_instructor(course_uuid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.courses 
        WHERE id = course_uuid 
        AND instructor_id = auth.uid()
    ) OR public.is_admin();
END;
$function$;