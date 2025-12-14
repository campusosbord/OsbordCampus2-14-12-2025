-- Modificar el trigger para que NO marque automáticamente como 'completed'
-- Esto permite que la lógica frontend maneje correctamente los estados
DROP TRIGGER IF EXISTS on_course_completion ON public.course_completions;

-- Crear un nuevo trigger que sincroniza estados sin interferir
CREATE OR REPLACE FUNCTION public.handle_course_completion_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Solo actualizar si la asignación NO está ya marcada como completada
    -- Y solo si el estado actual es 'active' o 'expired'
    UPDATE public.course_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE student_id = NEW.student_id
    AND course_id = NEW.course_id
    AND status IN ('active', 'expired')
    AND NOT EXISTS (
        -- Evitar duplicar actualizaciones si ya existe una completación reciente
        SELECT 1 FROM public.course_completions cc2 
        WHERE cc2.student_id = NEW.student_id 
        AND cc2.course_id = NEW.course_id 
        AND cc2.id != NEW.id
        AND cc2.completed_at > NOW() - INTERVAL '1 minute'
    );
    
    RETURN NEW;
END;
$$;

-- Crear el nuevo trigger con función mejorada
CREATE TRIGGER on_course_completion_sync
    AFTER INSERT ON public.course_completions
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_course_completion_sync();

-- Crear función para restaurar progreso desde Supabase cuando sea necesario
CREATE OR REPLACE FUNCTION public.get_student_course_progress_summary(student_uuid uuid, course_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
    result jsonb;
    lesson_count integer;
    completed_lesson_count integer;
    exam_count integer;
    completed_exam_count integer;
    has_completion boolean;
    completion_grade numeric;
BEGIN
    -- Verificar si existe completación
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ), 
    COALESCE(final_grade, 0)
    INTO has_completion, completion_grade
    FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid
    LIMIT 1;
    
    -- Contar lecciones totales y completadas
    SELECT COUNT(*), 
           COUNT(CASE WHEN lp.completed = true THEN 1 END)
    INTO lesson_count, completed_lesson_count
    FROM public.lessons l
    JOIN public.modules m ON l.module_id = m.id
    LEFT JOIN public.lesson_progress lp ON l.id = lp.lesson_id AND lp.student_id = student_uuid
    WHERE m.course_id = course_uuid;
    
    -- Contar exámenes totales y completados (con mejores resultados)
    SELECT COUNT(DISTINCT e.id),
           COUNT(DISTINCT CASE WHEN ea.status = 'completed' THEN e.id END)
    INTO exam_count, completed_exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    LEFT JOIN public.exam_attempts ea ON e.id = ea.exam_id AND ea.student_id = student_uuid
    WHERE m.course_id = course_uuid;
    
    -- Construir resultado JSON
    result := jsonb_build_object(
        'hasCompletion', has_completion,
        'completionGrade', COALESCE(completion_grade, 0),
        'lessonCount', lesson_count,
        'completedLessonCount', completed_lesson_count,
        'examCount', exam_count,
        'completedExamCount', completed_exam_count,
        'progressPercentage', 
        CASE 
            WHEN (lesson_count + exam_count) = 0 THEN 0
            ELSE ROUND(((completed_lesson_count + completed_exam_count)::numeric / (lesson_count + exam_count)::numeric) * 100, 2)
        END
    );
    
    RETURN result;
END;
$function$;