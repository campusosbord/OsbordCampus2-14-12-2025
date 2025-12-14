
-- Agregar campos para tiempo persistente en exam_attempts
ALTER TABLE public.exam_attempts 
ADD COLUMN time_remaining integer DEFAULT NULL,
ADD COLUMN last_activity timestamp with time zone DEFAULT now();

-- Crear función para calcular tiempo restante basado en actividad
CREATE OR REPLACE FUNCTION public.calculate_remaining_time(
    attempt_id uuid
) RETURNS integer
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
    
    -- Si ya tiene tiempo restante guardado, usarlo
    IF attempt_record.time_remaining IS NOT NULL THEN
        RETURN attempt_record.time_remaining;
    END IF;
    
    -- Extraer duración del examen en minutos
    exam_duration_minutes := COALESCE(
        CAST(regexp_replace(attempt_record.duration, '[^0-9]', '', 'g') AS integer),
        30
    );
    
    total_duration_seconds := exam_duration_minutes * 60;
    
    -- Calcular tiempo transcurrido desde el inicio
    elapsed_seconds := EXTRACT(EPOCH FROM (NOW() - attempt_record.started_at))::integer;
    
    -- Retornar tiempo restante (mínimo 0)
    RETURN GREATEST(0, total_duration_seconds - elapsed_seconds);
END;
$$;

-- Crear función para actualizar tiempo restante
CREATE OR REPLACE FUNCTION public.update_exam_time_remaining(
    attempt_id uuid,
    remaining_seconds integer
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.exam_attempts
    SET 
        time_remaining = remaining_seconds,
        last_activity = now(),
        updated_at = now()
    WHERE id = attempt_id;
END;
$$;

-- Crear función para verificar si un examen ha expirado
CREATE OR REPLACE FUNCTION public.is_exam_attempt_expired(
    attempt_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    remaining_time integer;
BEGIN
    SELECT public.calculate_remaining_time(attempt_id) INTO remaining_time;
    RETURN remaining_time <= 0;
END;
$$;

-- Crear trigger para actualizar automáticamente last_activity
CREATE OR REPLACE FUNCTION public.update_exam_last_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    NEW.last_activity = now();
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Aplicar trigger a exam_attempts
DROP TRIGGER IF EXISTS update_exam_last_activity_trigger ON public.exam_attempts;
CREATE TRIGGER update_exam_last_activity_trigger
    BEFORE UPDATE ON public.exam_attempts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_exam_last_activity();
