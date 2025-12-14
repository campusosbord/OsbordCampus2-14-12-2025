-- Create trigger function to automatically generate notifications for course completions
CREATE OR REPLACE FUNCTION public.create_course_completion_notification()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for course completions
DROP TRIGGER IF EXISTS trigger_course_completion_notification ON public.course_completions;
CREATE TRIGGER trigger_course_completion_notification
    AFTER INSERT ON public.course_completions
    FOR EACH ROW
    EXECUTE FUNCTION public.create_course_completion_notification();

-- Create trigger function for assignment creation notifications
CREATE OR REPLACE FUNCTION public.create_assignment_notification()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for assignment creation
DROP TRIGGER IF EXISTS trigger_assignment_notification ON public.course_assignments;
CREATE TRIGGER trigger_assignment_notification
    AFTER INSERT ON public.course_assignments
    FOR EACH ROW
    EXECUTE FUNCTION public.create_assignment_notification();