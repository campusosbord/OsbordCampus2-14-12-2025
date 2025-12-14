
-- Verificar y crear las columnas de email que faltan

-- 1. Agregar columnas de email (usando IF NOT EXISTS para evitar errores si ya existen)
DO $$ 
BEGIN
    -- lesson_progress
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'lesson_progress' 
                   AND column_name = 'student_email') THEN
        ALTER TABLE public.lesson_progress ADD COLUMN student_email text;
        RAISE NOTICE 'Added student_email to lesson_progress';
    ELSE
        RAISE NOTICE 'student_email already exists in lesson_progress';
    END IF;

    -- exam_attempts
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'exam_attempts' 
                   AND column_name = 'student_email') THEN
        ALTER TABLE public.exam_attempts ADD COLUMN student_email text;
        RAISE NOTICE 'Added student_email to exam_attempts';
    ELSE
        RAISE NOTICE 'student_email already exists in exam_attempts';
    END IF;

    -- course_completions
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'course_completions' 
                   AND column_name = 'student_email') THEN
        ALTER TABLE public.course_completions ADD COLUMN student_email text;
        RAISE NOTICE 'Added student_email to course_completions';
    ELSE
        RAISE NOTICE 'student_email already exists in course_completions';
    END IF;

    -- course_timers
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'course_timers' 
                   AND column_name = 'student_email') THEN
        ALTER TABLE public.course_timers ADD COLUMN student_email text;
        RAISE NOTICE 'Added student_email to course_timers';
    ELSE
        RAISE NOTICE 'student_email already exists in course_timers';
    END IF;

    -- notifications
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'notifications' 
                   AND column_name = 'recipient_email') THEN
        ALTER TABLE public.notifications ADD COLUMN recipient_email text;
        RAISE NOTICE 'Added recipient_email to notifications';
    ELSE
        RAISE NOTICE 'recipient_email already exists in notifications';
    END IF;
END $$;

-- 2. Verificar que las columnas se crearon correctamente
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name IN ('lesson_progress', 'exam_attempts', 'course_completions', 'course_timers', 'notifications')
AND column_name IN ('student_email', 'recipient_email')
ORDER BY table_name, column_name;
