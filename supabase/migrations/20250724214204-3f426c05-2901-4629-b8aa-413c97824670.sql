-- Fix remaining database functions security by adding SET search_path = '' to all remaining functions
-- Part 2: Continue fixing functions

-- 7. Fix sync_assignment_statuses function
CREATE OR REPLACE FUNCTION public.sync_assignment_statuses()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

-- 8. Fix is_enrolled_in_course function
CREATE OR REPLACE FUNCTION public.is_enrolled_in_course(course_uuid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    -- PRIORITY 1: Admins have unconditional access to all courses
    IF public.is_admin() THEN
        RETURN true;
    END IF;
    
    -- PRIORITY 2: Check if user has assignment (active OR completed but not expired)
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.course_assignments 
        WHERE course_id = course_uuid 
        AND student_id = auth.uid()
        AND (
            status = 'active' OR 
            (status = 'completed' AND (expires_at IS NULL OR expires_at >= NOW()))
        )
    );
END;
$function$;

-- 9. Fix get_student_course_progress_summary function
CREATE OR REPLACE FUNCTION public.get_student_course_progress_summary(student_uuid uuid, course_uuid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    result jsonb;
    lesson_count integer;
    completed_lesson_count integer;
    exam_count integer;
    completed_exam_count integer;
    live_class_count integer;
    has_completion boolean;
    completion_grade numeric;
    is_live_class_only_course boolean;
    progress_percentage numeric;
BEGIN
    -- Check if course is completed
    SELECT EXISTS(
        SELECT 1 FROM public.course_completions 
        WHERE student_id = student_uuid AND course_id = course_uuid
    ), 
    COALESCE(final_grade, 0)
    INTO has_completion, completion_grade
    FROM public.course_completions 
    WHERE student_id = student_uuid AND course_id = course_uuid
    LIMIT 1;
    
    -- Count lessons in the course
    SELECT COUNT(*)
    INTO lesson_count
    FROM public.lessons l
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid;
    
    -- Count completed lessons by student
    SELECT COUNT(*)
    INTO completed_lesson_count
    FROM public.lesson_progress lp
    JOIN public.lessons l ON lp.lesson_id = l.id
    JOIN public.modules m ON l.module_id = m.id
    WHERE m.course_id = course_uuid 
    AND lp.student_id = student_uuid 
    AND lp.completed = true;
    
    -- Count exams in the course
    SELECT COUNT(*)
    INTO exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    WHERE m.course_id = course_uuid;
    
    -- Count completed exams by student
    SELECT COUNT(DISTINCT e.id)
    INTO completed_exam_count
    FROM public.exams e
    JOIN public.modules m ON e.module_id = m.id
    LEFT JOIN public.exam_attempts ea ON e.id = ea.exam_id AND ea.student_id = student_uuid
    WHERE m.course_id = course_uuid
    AND ea.status = 'completed';
    
    -- Count live classes in the course
    SELECT COUNT(*)
    INTO live_class_count
    FROM public.live_classes lc
    WHERE lc.course_id = course_uuid;
    
    -- Determine if this is a live-class-only course
    is_live_class_only_course := (lesson_count = 0 AND exam_count = 0 AND live_class_count > 0);
    
    -- Calculate progress percentage based on course type
    IF is_live_class_only_course THEN
        -- For live-class-only courses: 100% if completed, 0% if not
        IF has_completion THEN
            progress_percentage := 100;
        ELSE
            progress_percentage := 0;
        END IF;
    ELSE
        -- For regular courses: use lesson and exam progress
        DECLARE
            total_items integer := lesson_count + exam_count;
            completed_items integer := completed_lesson_count + completed_exam_count;
        BEGIN
            IF total_items > 0 THEN
                progress_percentage := ROUND((completed_items::numeric / total_items::numeric) * 100, 2);
            ELSE
                progress_percentage := 0;
            END IF;
        END;
    END IF;
    
    -- Build result JSON
    result := jsonb_build_object(
        'hasCompletion', has_completion,
        'completionGrade', COALESCE(completion_grade, 0),
        'lessonCount', lesson_count,
        'completedLessonCount', completed_lesson_count,
        'examCount', exam_count,
        'completedExamCount', completed_exam_count,
        'liveClassCount', live_class_count,
        'isLiveClassOnlyCourse', is_live_class_only_course,
        'progressPercentage', progress_percentage
    );
    
    RETURN result;
END;
$function$;

-- 10. Fix create_course_completion_notification function
CREATE OR REPLACE FUNCTION public.create_course_completion_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    course_record RECORD;
    student_record RECORD;
    instructor_record RECORD;
BEGIN
    -- Get course information
    SELECT title, instructor_id INTO course_record
    FROM public.courses 
    WHERE id = NEW.course_id;
    
    -- Get student information
    SELECT name INTO student_record
    FROM public.profiles 
    WHERE id = NEW.student_id;
    
    -- Get instructor information
    SELECT name INTO instructor_record
    FROM public.profiles 
    WHERE id = course_record.instructor_id;
    
    -- Create notification for the instructor
    INSERT INTO public.notifications (
        title,
        message,
        type,
        recipient_id,
        course_completion_id,
        read,
        hidden
    ) VALUES (
        'Curso Completado',
        student_record.name || ' ha completado el curso "' || course_record.title || '" con una calificación de ' || NEW.final_grade || '%',
        'course_completion',
        course_record.instructor_id,
        NEW.id,
        false,
        false
    );
    
    -- If there are admins, also notify them
    INSERT INTO public.notifications (
        title,
        message,
        type,
        recipient_id,
        course_completion_id,
        read,
        hidden
    )
    SELECT 
        'Curso Completado',
        student_record.name || ' ha completado el curso "' || course_record.title || '" con una calificación de ' || NEW.final_grade || '%',
        'course_completion',
        p.id,
        NEW.id,
        false,
        false
    FROM public.profiles p
    WHERE p.role = 'admin' AND p.id != course_record.instructor_id;
    
    RETURN NEW;
END;
$function$;

-- 11. Fix create_assignment_notification function
CREATE OR REPLACE FUNCTION public.create_assignment_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    course_record RECORD;
    student_record RECORD;
    instructor_record RECORD;
BEGIN
    -- Only create notification for new assignments (not updates)
    IF TG_OP = 'INSERT' THEN
        -- Get course information
        SELECT title, instructor_id INTO course_record
        FROM public.courses 
        WHERE id = NEW.course_id;
        
        -- Get student information
        SELECT name INTO student_record
        FROM public.profiles 
        WHERE id = NEW.student_id;
        
        -- Create notification for the student
        INSERT INTO public.notifications (
            title,
            message,
            type,
            recipient_id,
            assignment_id,
            read,
            hidden
        ) VALUES (
            'Nuevo Curso Asignado',
            'Se te ha asignado el curso "' || course_record.title || '"' || 
            CASE 
                WHEN NEW.expires_at IS NOT NULL 
                THEN ' - Vence el ' || TO_CHAR(NEW.expires_at, 'DD/MM/YYYY')
                ELSE ''
            END,
            'assignment_created',
            NEW.student_id,
            NEW.id,
            false,
            false
        );
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 12. Fix update_exam_time_remaining function
CREATE OR REPLACE FUNCTION public.update_exam_time_remaining(attempt_id uuid, remaining_seconds integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    UPDATE public.exam_attempts
    SET 
        time_remaining = remaining_seconds,
        last_activity = now(),
        updated_at = now()
    WHERE id = attempt_id;
END;
$function$;