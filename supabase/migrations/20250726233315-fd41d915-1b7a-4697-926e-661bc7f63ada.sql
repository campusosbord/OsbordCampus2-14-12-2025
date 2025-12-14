
-- 1. Crear triggers automáticos para sincronizar emails en todas las tablas

-- Trigger para course_assignments (ya existe la función sync_assignment_email)
DROP TRIGGER IF EXISTS sync_assignment_email_trigger ON public.course_assignments;
CREATE TRIGGER sync_assignment_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_assignments
    FOR EACH ROW EXECUTE FUNCTION sync_assignment_email();

-- Trigger para lesson_progress
DROP TRIGGER IF EXISTS sync_lesson_progress_email_trigger ON public.lesson_progress;
CREATE TRIGGER sync_lesson_progress_email_trigger
    BEFORE INSERT OR UPDATE ON public.lesson_progress
    FOR EACH ROW EXECUTE FUNCTION sync_lesson_progress_email();

-- Trigger para exam_attempts
DROP TRIGGER IF EXISTS sync_exam_attempts_email_trigger ON public.exam_attempts;
CREATE TRIGGER sync_exam_attempts_email_trigger
    BEFORE INSERT OR UPDATE ON public.exam_attempts
    FOR EACH ROW EXECUTE FUNCTION sync_exam_attempts_email();

-- Trigger para course_completions
DROP TRIGGER IF EXISTS sync_course_completions_email_trigger ON public.course_completions;
CREATE TRIGGER sync_course_completions_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_completions
    FOR EACH ROW EXECUTE FUNCTION sync_course_completions_email();

-- Trigger para course_timers
DROP TRIGGER IF EXISTS sync_course_timers_email_trigger ON public.course_timers;
CREATE TRIGGER sync_course_timers_email_trigger
    BEFORE INSERT OR UPDATE ON public.course_timers
    FOR EACH ROW EXECUTE FUNCTION sync_course_timers_email();

-- Trigger para notifications
DROP TRIGGER IF EXISTS sync_notifications_email_trigger ON public.notifications;
CREATE TRIGGER sync_notifications_email_trigger
    BEFORE INSERT OR UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION sync_notifications_email();

-- 2. Función maestra para ejecutar todas las sincronizaciones de emails existentes
CREATE OR REPLACE FUNCTION public.sync_all_existing_emails()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    result jsonb;
BEGIN
    -- Ejecutar todas las funciones de sincronización existentes
    PERFORM public.sync_existing_assignment_emails();
    PERFORM public.sync_existing_lesson_progress_emails();
    PERFORM public.sync_existing_exam_attempts_emails();
    PERFORM public.sync_existing_course_completions_emails();
    PERFORM public.sync_existing_course_timers_emails();
    PERFORM public.sync_existing_notifications_emails();
    
    -- Devolver estadísticas
    result := jsonb_build_object(
        'assignments_synced', (SELECT COUNT(*) FROM public.course_assignments WHERE student_email IS NOT NULL),
        'lesson_progress_synced', (SELECT COUNT(*) FROM public.lesson_progress WHERE student_email IS NOT NULL),
        'exam_attempts_synced', (SELECT COUNT(*) FROM public.exam_attempts WHERE student_email IS NOT NULL),
        'course_completions_synced', (SELECT COUNT(*) FROM public.course_completions WHERE student_email IS NOT NULL),
        'course_timers_synced', (SELECT COUNT(*) FROM public.course_timers WHERE student_email IS NOT NULL),
        'notifications_synced', (SELECT COUNT(*) FROM public.notifications WHERE recipient_email IS NOT NULL),
        'success', true,
        'message', 'Todos los emails existentes han sido sincronizados'
    );
    
    RETURN result;
END;
$function$;

-- 3. Función maestra para la reconciliación completa durante importación
CREATE OR REPLACE FUNCTION public.execute_import_reconciliation()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    sync_result jsonb;
    reconciliation_result jsonb;
    validation_result jsonb;
    final_result jsonb;
BEGIN
    RAISE NOTICE '🔄 Iniciando proceso completo de reconciliación para importación...';
    
    -- Paso 1: Sincronizar todos los emails existentes
    SELECT public.sync_all_existing_emails() INTO sync_result;
    RAISE NOTICE '✅ Sincronización de emails completada';
    
    -- Paso 2: Ejecutar reconciliación global por email
    SELECT public.execute_global_email_reconciliation() INTO reconciliation_result;
    RAISE NOTICE '✅ Reconciliación por email completada';
    
    -- Paso 3: Validar consistencia final
    SELECT public.validate_all_email_consistency() INTO validation_result;
    RAISE NOTICE '✅ Validación de consistencia completada';
    
    -- Construir resultado final
    final_result := jsonb_build_object(
        'sync_phase', sync_result,
        'reconciliation_phase', reconciliation_result,
        'validation_phase', validation_result,
        'success', true,
        'message', 'Proceso de reconciliación de importación completado exitosamente'
    );
    
    RAISE NOTICE '🎉 Proceso completo de reconciliación finalizado exitosamente';
    
    RETURN final_result;
END;
$function$;

-- 4. Función para limpieza y mantenimiento automático
CREATE OR REPLACE FUNCTION public.cleanup_orphaned_records()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    result jsonb;
    assignments_cleaned integer := 0;
    progress_cleaned integer := 0;
    attempts_cleaned integer := 0;
    completions_cleaned integer := 0;
    timers_cleaned integer := 0;
    notifications_cleaned integer := 0;
BEGIN
    RAISE NOTICE '🧹 Iniciando limpieza de registros huérfanos...';
    
    -- Limpiar asignaciones huérfanas (sin curso o estudiante válido)
    WITH deleted_assignments AS (
        DELETE FROM public.course_assignments 
        WHERE NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id)
           OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = student_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO assignments_cleaned FROM deleted_assignments;
    
    -- Limpiar progreso huérfano (sin lección o estudiante válido)
    WITH deleted_progress AS (
        DELETE FROM public.lesson_progress 
        WHERE NOT EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id)
           OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = student_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO progress_cleaned FROM deleted_progress;
    
    -- Limpiar intentos huérfanos (sin examen o estudiante válido)
    WITH deleted_attempts AS (
        DELETE FROM public.exam_attempts 
        WHERE NOT EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id)
           OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = student_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO attempts_cleaned FROM deleted_attempts;
    
    -- Limpiar completaciones huérfanas (sin curso o estudiante válido)
    WITH deleted_completions AS (
        DELETE FROM public.course_completions 
        WHERE NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id)
           OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = student_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO completions_cleaned FROM deleted_completions;
    
    -- Limpiar temporizadores huérfanos (sin curso o estudiante válido)
    WITH deleted_timers AS (
        DELETE FROM public.course_timers 
        WHERE NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id)
           OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = student_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO timers_cleaned FROM deleted_timers;
    
    -- Limpiar notificaciones huérfanas (sin destinatario válido)
    WITH deleted_notifications AS (
        DELETE FROM public.notifications 
        WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = recipient_id)
        RETURNING id
    )
    SELECT COUNT(*) INTO notifications_cleaned FROM deleted_notifications;
    
    result := jsonb_build_object(
        'assignments_cleaned', assignments_cleaned,
        'lesson_progress_cleaned', progress_cleaned,
        'exam_attempts_cleaned', attempts_cleaned,
        'course_completions_cleaned', completions_cleaned,
        'course_timers_cleaned', timers_cleaned,
        'notifications_cleaned', notifications_cleaned,
        'total_cleaned', assignments_cleaned + progress_cleaned + attempts_cleaned + completions_cleaned + timers_cleaned + notifications_cleaned,
        'success', true
    );
    
    RAISE NOTICE '✅ Limpieza completada: % registros eliminados', 
        assignments_cleaned + progress_cleaned + attempts_cleaned + completions_cleaned + timers_cleaned + notifications_cleaned;
    
    RETURN result;
END;
$function$;

-- 5. Función para estadísticas completas del sistema
CREATE OR REPLACE FUNCTION public.get_system_reconciliation_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    result jsonb;
BEGIN
    result := jsonb_build_object(
        'assignments', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.course_assignments),
            'with_email', (SELECT COUNT(*) FROM public.course_assignments WHERE student_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.course_assignments WHERE student_email IS NULL)
        ),
        'lesson_progress', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.lesson_progress),
            'with_email', (SELECT COUNT(*) FROM public.lesson_progress WHERE student_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.lesson_progress WHERE student_email IS NULL)
        ),
        'exam_attempts', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.exam_attempts),
            'with_email', (SELECT COUNT(*) FROM public.exam_attempts WHERE student_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.exam_attempts WHERE student_email IS NULL)
        ),
        'course_completions', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.course_completions),
            'with_email', (SELECT COUNT(*) FROM public.course_completions WHERE student_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.course_completions WHERE student_email IS NULL)
        ),
        'course_timers', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.course_timers),
            'with_email', (SELECT COUNT(*) FROM public.course_timers WHERE student_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.course_timers WHERE student_email IS NULL)
        ),
        'notifications', jsonb_build_object(
            'total', (SELECT COUNT(*) FROM public.notifications),
            'with_email', (SELECT COUNT(*) FROM public.notifications WHERE recipient_email IS NOT NULL),
            'without_email', (SELECT COUNT(*) FROM public.notifications WHERE recipient_email IS NULL)
        )
    );
    
    RETURN result;
END;
$function$;
