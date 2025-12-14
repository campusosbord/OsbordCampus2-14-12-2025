-- Corregir la función calculate_remaining_time para usar time_remaining persistente
CREATE OR REPLACE FUNCTION public.calculate_remaining_time(attempt_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
$$;

-- Función mejorada para verificar expiración basada en time_remaining
CREATE OR REPLACE FUNCTION public.is_exam_attempt_expired(attempt_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
$$;

-- Función para forzar guardado de tiempo con heartbeat
CREATE OR REPLACE FUNCTION public.update_exam_heartbeat(attempt_id uuid, remaining_seconds integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.exam_attempts
    SET 
        time_remaining = remaining_seconds,
        last_activity = NOW(),
        updated_at = NOW()
    WHERE id = attempt_id 
    AND status = 'in_progress'; -- Solo actualizar intentos en progreso
END;
$$;