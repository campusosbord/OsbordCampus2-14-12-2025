
-- Paso 1: Agregar columna student_email a course_assignments
ALTER TABLE public.course_assignments 
ADD COLUMN student_email text;

-- Crear índice para mejorar performance en búsquedas por email
CREATE INDEX idx_course_assignments_student_email 
ON public.course_assignments(student_email);

-- Paso 2: Función para sincronizar emails existentes (migración de datos actuales)
CREATE OR REPLACE FUNCTION public.sync_existing_assignment_emails()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    -- Actualizar todas las asignaciones existentes con el email correspondiente
    UPDATE public.course_assignments 
    SET student_email = p.email
    FROM public.profiles p
    WHERE course_assignments.student_id = p.id
    AND course_assignments.student_email IS NULL;
    
    RAISE NOTICE 'Sincronizados emails para % asignaciones', 
        (SELECT COUNT(*) FROM public.course_assignments WHERE student_email IS NOT NULL);
END;
$function$;

-- Ejecutar la sincronización inicial
SELECT public.sync_existing_assignment_emails();

-- Paso 3: Función trigger para mantener sincronización automática
CREATE OR REPLACE FUNCTION public.sync_assignment_email()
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
    
    -- Asignar el email a la nueva/actualizada asignación
    IF user_email IS NOT NULL THEN
        NEW.student_email := user_email;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Crear trigger para INSERT y UPDATE
CREATE TRIGGER sync_assignment_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_assignments
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_assignment_email();

-- Paso 4: Función para buscar usuario por email (útil para importaciones)
CREATE OR REPLACE FUNCTION public.find_student_by_email(email_param text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    student_uuid uuid;
BEGIN
    SELECT id INTO student_uuid
    FROM public.profiles
    WHERE email = email_param
    LIMIT 1;
    
    RETURN student_uuid;
END;
$function$;

-- Paso 5: Función para reconectar asignaciones por email
CREATE OR REPLACE FUNCTION public.reconnect_assignments_by_email()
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
    -- Contar asignaciones huérfanas (donde el student_id no existe en profiles)
    SELECT COUNT(*) INTO total_orphaned
    FROM public.course_assignments ca
    WHERE NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = ca.student_id
    )
    AND ca.student_email IS NOT NULL;
    
    -- Intentar reconectar usando el email
    UPDATE public.course_assignments
    SET student_id = p.id
    FROM public.profiles p
    WHERE course_assignments.student_email = p.email
    AND NOT EXISTS (
        SELECT 1 FROM public.profiles p2 WHERE p2.id = course_assignments.student_id
    );
    
    GET DIAGNOSTICS reconnected_count = ROW_COUNT;
    
    -- Construir resultado
    result := jsonb_build_object(
        'total_orphaned', total_orphaned,
        'reconnected', reconnected_count,
        'remaining_orphaned', total_orphaned - reconnected_count,
        'success', true
    );
    
    RAISE NOTICE 'Reconectadas % de % asignaciones huérfanas por email', 
        reconnected_count, total_orphaned;
    
    RETURN result;
END;
$function$;

-- Paso 6: Función de validación para detectar inconsistencias
CREATE OR REPLACE FUNCTION public.validate_assignment_email_consistency()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    inconsistent_count integer;
    missing_email_count integer;
    result jsonb;
BEGIN
    -- Contar asignaciones con emails inconsistentes
    SELECT COUNT(*) INTO inconsistent_count
    FROM public.course_assignments ca
    JOIN public.profiles p ON ca.student_id = p.id
    WHERE ca.student_email != p.email;
    
    -- Contar asignaciones sin email
    SELECT COUNT(*) INTO missing_email_count
    FROM public.course_assignments ca
    WHERE ca.student_email IS NULL;
    
    -- Construir resultado
    result := jsonb_build_object(
        'inconsistent_emails', inconsistent_count,
        'missing_emails', missing_email_count,
        'is_consistent', (inconsistent_count = 0 AND missing_email_count = 0),
        'total_assignments', (SELECT COUNT(*) FROM public.course_assignments)
    );
    
    RETURN result;
END;
$function$;
