
-- Fase 1: Modificaciones de Base de Datos

-- 1. Agregar columnas de email a las tablas
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS student_email text;
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS student_email text;
ALTER TABLE public.course_completions ADD COLUMN IF NOT EXISTS student_email text;
ALTER TABLE public.course_timers ADD COLUMN IF NOT EXISTS student_email text;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS recipient_email text;

-- 2. Crear función para sincronizar emails en lesson_progress
CREATE OR REPLACE FUNCTION public.sync_lesson_progress_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Obtener el email del usuario
    SELECT email INTO user_email
    FROM public.profiles
    WHERE id = NEW.student_id;
    
    -- Asignar el email al progreso de lección
    IF user_email IS NOT NULL THEN
        NEW.student_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 3. Crear función para sincronizar emails en exam_attempts
CREATE OR REPLACE FUNCTION public.sync_exam_attempts_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Obtener el email del usuario
    SELECT email INTO user_email
    FROM public.profiles
    WHERE id = NEW.student_id;
    
    -- Asignar el email al intento de examen
    IF user_email IS NOT NULL THEN
        NEW.student_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 4. Crear función para sincronizar emails en course_completions
CREATE OR REPLACE FUNCTION public.sync_course_completions_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Obtener el email del usuario
    SELECT email INTO user_email
    FROM public.profiles
    WHERE id = NEW.student_id;
    
    -- Asignar el email a la completación del curso
    IF user_email IS NOT NULL THEN
        NEW.student_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 5. Crear función para sincronizar emails en course_timers
CREATE OR REPLACE FUNCTION public.sync_course_timers_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Obtener el email del usuario
    SELECT email INTO user_email
    FROM public.profiles
    WHERE id = NEW.student_id;
    
    -- Asignar el email al temporizador del curso
    IF user_email IS NOT NULL THEN
        NEW.student_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 6. Crear función para sincronizar emails en notifications
CREATE OR REPLACE FUNCTION public.sync_notifications_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Obtener el email del usuario
    SELECT email INTO user_email
    FROM public.profiles
    WHERE id = NEW.recipient_id;
    
    -- Asignar el email a la notificación
    IF user_email IS NOT NULL THEN
        NEW.recipient_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 7. Crear triggers para sincronización automática
CREATE TRIGGER sync_lesson_progress_email_trigger
    BEFORE INSERT OR UPDATE ON public.lesson_progress
    FOR EACH ROW EXECUTE FUNCTION public.sync_lesson_progress_email();

CREATE TRIGGER sync_exam_attempts_email_trigger
    BEFORE INSERT OR UPDATE ON public.exam_attempts
    FOR EACH ROW EXECUTE FUNCTION public.sync_exam_attempts_email();

CREATE TRIGGER sync_course_completions_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_completions
    FOR EACH ROW EXECUTE FUNCTION public.sync_course_completions_email();

CREATE TRIGGER sync_course_timers_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_timers
    FOR EACH ROW EXECUTE FUNCTION public.sync_course_timers_email();

CREATE TRIGGER sync_notifications_email_trigger
    BEFORE INSERT OR UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION public.sync_notifications_email();

-- 8. Funciones para buscar usuarios por email (similares a find_student_by_email)
CREATE OR REPLACE FUNCTION public.find_user_by_email(email_param text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    user_uuid uuid;
BEGIN
    SELECT id INTO user_uuid
    FROM public.profiles
    WHERE email = email_param
    LIMIT 1;
    
    RETURN user_uuid;
END;
$function$;

-- 9. Función para reconciliación masiva de lesson_progress por email
CREATE OR REPLACE FUNCTION public.reconnect_lesson_progress_by_email()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    reconnected_count integer := 0;
    total_orphaned integer;
    result jsonb;
BEGIN
    -- Contar progreso huérfano
    SELECT COUNT(*) INTO total_orphaned
    FROM public.lesson_progress lp
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = lp.student_id
    )
    AND lp.student_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.lesson_progress
    SET student_id = p.id
    FROM public.profiles p
    WHERE lesson_progress.student_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = lesson_progress.student_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    result := jsonb_build_object(
        'table', 'lesson_progress',
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count
    );
    
    RETURN result;
END;
$function$;

-- 10. Función para reconciliación masiva de exam_attempts por email
CREATE OR REPLACE FUNCTION public.reconnect_exam_attempts_by_email()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    reconnected_count integer := 0;
    total_orphaned integer;
    result jsonb;
BEGIN
    -- Contar intentos huérfanos
    SELECT COUNT(*) INTO total_orphaned
    FROM public.exam_attempts ea
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = ea.student_id
    )
    AND ea.student_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.exam_attempts
    SET student_id = p.id
    FROM public.profiles p
    WHERE exam_attempts.student_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = exam_attempts.student_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    result := jsonb_build_object(
        'table', 'exam_attempts',
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count
    );
    
    RETURN result;
END;
$function$;

-- 11. Función para reconciliación masiva de course_completions por email
CREATE OR REPLACE FUNCTION public.reconnect_course_completions_by_email()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    reconnected_count integer := 0;
    total_orphaned integer;
    result jsonb;
BEGIN
    -- Contar completaciones huérfanas
    SELECT COUNT(*) INTO total_orphaned
    FROM public.course_completions cc
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = cc.student_id
    )
    AND cc.student_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.course_completions
    SET student_id = p.id
    FROM public.profiles p
    WHERE course_completions.student_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = course_completions.student_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    result := jsonb_build_object(
        'table', 'course_completions',
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count
    );
    
    RETURN result;
END;
$function$;

-- 12. Función para reconciliación masiva de course_timers por email
CREATE OR REPLACE FUNCTION public.reconnect_course_timers_by_email()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    reconnected_count integer := 0;
    total_orphaned integer;
    result jsonb;
BEGIN
    -- Contar temporizadores huérfanos
    SELECT COUNT(*) INTO total_orphaned
    FROM public.course_timers ct
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = ct.student_id
    )
    AND ct.student_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.course_timers
    SET student_id = p.id
    FROM public.profiles p
    WHERE course_timers.student_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = course_timers.student_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    result := jsonb_build_object(
        'table', 'course_timers',
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count
    );
    
    RETURN result;
END;
$function$;

-- 13. Función para reconciliación masiva de notifications por email
CREATE OR REPLACE FUNCTION public.reconnect_notifications_by_email()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    reconnected_count integer := 0;
    total_orphaned integer;
    result jsonb;
BEGIN
    -- Contar notificaciones huérfanas
    SELECT COUNT(*) INTO total_orphaned
    FROM public.notifications n
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = n.recipient_id
    )
    AND n.recipient_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.notifications
    SET recipient_id = p.id
    FROM public.profiles p
    WHERE notifications.recipient_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = notifications.recipient_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    result := jsonb_build_object(
        'table', 'notifications',
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count
    );
    
    RETURN result;
END;
$function$;

-- 14. Sincronizar emails existentes (ejecutar una sola vez)
UPDATE public.lesson_progress 
SET student_email = p.email
FROM public.profiles p
WHERE lesson_progress.student_id = p.id
AND lesson_progress.student_email IS NULL;

UPDATE public.exam_attempts 
SET student_email = p.email
FROM public.profiles p
WHERE exam_attempts.student_id = p.id
AND exam_attempts.student_email IS NULL;

UPDATE public.course_completions 
SET student_email = p.email
FROM public.profiles p
WHERE course_completions.student_id = p.id
AND course_completions.student_email IS NULL;

UPDATE public.course_timers 
SET student_email = p.email
FROM public.profiles p
WHERE course_timers.student_id = p.id
AND course_timers.student_email IS NULL;

UPDATE public.notifications 
SET recipient_email = p.email
FROM public.profiles p
WHERE notifications.recipient_id = p.id
AND notifications.recipient_email IS NULL;

-- 15. Función de validación para verificar consistencia de emails
CREATE OR REPLACE FUNCTION public.validate_all_email_consistency()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    lesson_progress_inconsistent integer;
    exam_attempts_inconsistent integer;
    course_completions_inconsistent integer;
    course_timers_inconsistent integer;
    notifications_inconsistent integer;
    result jsonb;
BEGIN
    -- Verificar lesson_progress
    SELECT COUNT(*) INTO lesson_progress_inconsistent
    FROM public.lesson_progress lp
    JOIN public.profiles p ON lp.student_id = p.id
    WHERE lp.student_email != p.email;
    
    -- Verificar exam_attempts
    SELECT COUNT(*) INTO exam_attempts_inconsistent
    FROM public.exam_attempts ea
    JOIN public.profiles p ON ea.student_id = p.id
    WHERE ea.student_email != p.email;
    
    -- Verificar course_completions
    SELECT COUNT(*) INTO course_completions_inconsistent
    FROM public.course_completions cc
    JOIN public.profiles p ON cc.student_id = p.id
    WHERE cc.student_email != p.email;
    
    -- Verificar course_timers
    SELECT COUNT(*) INTO course_timers_inconsistent
    FROM public.course_timers ct
    JOIN public.profiles p ON ct.student_id = p.id
    WHERE ct.student_email != p.email;
    
    -- Verificar notifications
    SELECT COUNT(*) INTO notifications_inconsistent
    FROM public.notifications n
    JOIN public.profiles p ON n.recipient_id = p.id
    WHERE n.recipient_email != p.email;
    
    result := jsonb_build_object(
        'lesson_progress_inconsistent', lesson_progress_inconsistent,
        'exam_attempts_inconsistent', exam_attempts_inconsistent,
        'course_completions_inconsistent', course_completions_inconsistent,
        'course_timers_inconsistent', course_timers_inconsistent,
        'notifications_inconsistent', notifications_inconsistent,
        'total_inconsistent', lesson_progress_inconsistent + exam_attempts_inconsistent + course_completions_inconsistent + course_timers_inconsistent + notifications_inconsistent
    );
    
    RETURN result;
END;
$function$;
