-- ============================================
-- SUPABASE LMS MIGRATION - COMPLETE DATABASE SCHEMA
-- ============================================

-- Create custom types
CREATE TYPE public.user_role AS ENUM ('admin', 'instructor', 'student');
CREATE TYPE public.assignment_status AS ENUM ('active', 'completed', 'cancelled', 'expired');
CREATE TYPE public.lesson_type AS ENUM ('text', 'image', 'video');
CREATE TYPE public.question_type AS ENUM ('multiple_choice', 'true_false');
CREATE TYPE public.exam_attempt_status AS ENUM ('in_progress', 'completed', 'abandoned');
CREATE TYPE public.notification_type AS ENUM ('course_completion', 'assignment_created', 'success', 'warning', 'info');
CREATE TYPE public.live_class_platform AS ENUM ('zoom', 'google-meet', 'discord', 'other');

-- ============================================
-- 1. PROFILES TABLE (User management)
-- ============================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role user_role NOT NULL DEFAULT 'student',
    avatar TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 2. COURSES TABLE
-- ============================================
CREATE TABLE public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    instructor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    duration TEXT,
    category TEXT,
    cover_image TEXT,
    thumbnail TEXT,
    published BOOLEAN DEFAULT false,
    passing_grade INTEGER DEFAULT 70,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 3. MODULES TABLE
-- ============================================
CREATE TABLE public.modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 4. LESSONS TABLE
-- ============================================
CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    type lesson_type NOT NULL,
    content TEXT,
    video_url TEXT,
    image_url TEXT,
    duration TEXT,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 5. EXAMS TABLE
-- ============================================
CREATE TABLE public.exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    duration TEXT,
    max_attempts INTEGER DEFAULT 3,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 6. EXAM QUESTIONS TABLE
-- ============================================
CREATE TABLE public.exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    type question_type NOT NULL,
    options JSONB, -- Array of options for multiple choice
    correct_answer TEXT NOT NULL,
    points INTEGER DEFAULT 1,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 7. LIVE CLASSES TABLE
-- ============================================
CREATE TABLE public.live_classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    platform live_class_platform NOT NULL,
    custom_platform_name TEXT,
    meeting_link TEXT NOT NULL,
    notes TEXT,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 8. COURSE ASSIGNMENTS TABLE
-- ============================================
CREATE TABLE public.course_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status assignment_status NOT NULL DEFAULT 'active',
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    duration_amount INTEGER,
    duration_unit TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, student_id)
);

-- ============================================
-- 9. LESSON PROGRESS TABLE
-- ============================================
CREATE TABLE public.lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMP WITH TIME ZONE,
    time_spent INTEGER DEFAULT 0, -- in seconds
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(lesson_id, student_id)
);

-- ============================================
-- 10. EXAM ATTEMPTS TABLE
-- ============================================
CREATE TABLE public.exam_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL,
    status exam_attempt_status NOT NULL DEFAULT 'in_progress',
    started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    score INTEGER DEFAULT 0,
    percentage DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 11. EXAM ANSWERS TABLE
-- ============================================
CREATE TABLE public.exam_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.exam_questions(id) ON DELETE CASCADE,
    answer TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(attempt_id, question_id)
);

-- ============================================
-- 12. COURSE COMPLETIONS TABLE
-- ============================================
CREATE TABLE public.course_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    final_grade DECIMAL(5,2) NOT NULL,
    hidden BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, student_id)
);

-- ============================================
-- 13. NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    course_completion_id UUID REFERENCES public.course_completions(id) ON DELETE SET NULL,
    assignment_id UUID REFERENCES public.course_assignments(id) ON DELETE SET NULL,
    read BOOLEAN DEFAULT false,
    hidden BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- 14. COURSE TIMERS TABLE
-- ============================================
CREATE TABLE public.course_timers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_time INTEGER DEFAULT 0, -- in seconds
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, student_id)
);

-- ============================================
-- 15. SYSTEM SETTINGS TABLE
-- ============================================
CREATE TABLE public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_timers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================

-- Function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
BEGIN
    RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is instructor
CREATE OR REPLACE FUNCTION public.is_instructor()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (SELECT role IN ('admin', 'instructor') FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is course instructor
CREATE OR REPLACE FUNCTION public.is_course_instructor(course_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.courses 
        WHERE id = course_uuid 
        AND instructor_id = auth.uid()
    ) OR public.is_admin();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is enrolled in course
CREATE OR REPLACE FUNCTION public.is_enrolled_in_course(course_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.course_assignments 
        WHERE course_id = course_uuid 
        AND student_id = auth.uid()
        AND status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- PROFILES POLICIES
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete profiles" ON public.profiles FOR DELETE USING (public.is_admin());

-- COURSES POLICIES
CREATE POLICY "Anyone can view published courses" ON public.courses FOR SELECT USING (published = true OR public.is_instructor() OR public.is_course_instructor(id));
CREATE POLICY "Instructors can manage courses" ON public.courses FOR ALL USING (public.is_instructor());

-- MODULES POLICIES
CREATE POLICY "Users can view modules if enrolled or instructor" ON public.modules FOR SELECT USING (
    public.is_course_instructor(course_id) OR public.is_enrolled_in_course(course_id)
);
CREATE POLICY "Instructors can manage modules" ON public.modules FOR ALL USING (public.is_course_instructor(course_id));

-- LESSONS POLICIES
CREATE POLICY "Users can view lessons if enrolled or instructor" ON public.lessons FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.modules m 
        WHERE m.id = module_id 
        AND (public.is_course_instructor(m.course_id) OR public.is_enrolled_in_course(m.course_id))
    )
);
CREATE POLICY "Instructors can manage lessons" ON public.lessons FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.modules m 
        WHERE m.id = module_id 
        AND public.is_course_instructor(m.course_id)
    )
);

-- EXAMS POLICIES
CREATE POLICY "Users can view exams if enrolled or instructor" ON public.exams FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.modules m 
        WHERE m.id = module_id 
        AND (public.is_course_instructor(m.course_id) OR public.is_enrolled_in_course(m.course_id))
    )
);
CREATE POLICY "Instructors can manage exams" ON public.exams FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.modules m 
        WHERE m.id = module_id 
        AND public.is_course_instructor(m.course_id)
    )
);

-- EXAM QUESTIONS POLICIES
CREATE POLICY "Users can view exam questions if enrolled or instructor" ON public.exam_questions FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.exams e 
        JOIN public.modules m ON e.module_id = m.id
        WHERE e.id = exam_id 
        AND (public.is_course_instructor(m.course_id) OR public.is_enrolled_in_course(m.course_id))
    )
);
CREATE POLICY "Instructors can manage exam questions" ON public.exam_questions FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.exams e 
        JOIN public.modules m ON e.module_id = m.id
        WHERE e.id = exam_id 
        AND public.is_course_instructor(m.course_id)
    )
);

-- LIVE CLASSES POLICIES
CREATE POLICY "Users can view live classes if enrolled or instructor" ON public.live_classes FOR SELECT USING (
    public.is_course_instructor(course_id) OR public.is_enrolled_in_course(course_id)
);
CREATE POLICY "Instructors can manage live classes" ON public.live_classes FOR ALL USING (public.is_course_instructor(course_id));

-- COURSE ASSIGNMENTS POLICIES
CREATE POLICY "Students can view own assignments" ON public.course_assignments FOR SELECT USING (
    student_id = auth.uid() OR public.is_course_instructor(course_id)
);
CREATE POLICY "Instructors can manage assignments" ON public.course_assignments FOR ALL USING (
    public.is_course_instructor(course_id)
);

-- LESSON PROGRESS POLICIES
CREATE POLICY "Students can view own progress" ON public.lesson_progress FOR SELECT USING (
    student_id = auth.uid() OR 
    EXISTS (
        SELECT 1 FROM public.lessons l 
        JOIN public.modules m ON l.module_id = m.id
        WHERE l.id = lesson_id 
        AND public.is_course_instructor(m.course_id)
    )
);
CREATE POLICY "Students can update own progress" ON public.lesson_progress FOR ALL USING (student_id = auth.uid());

-- EXAM ATTEMPTS POLICIES
CREATE POLICY "Students can view own attempts" ON public.exam_attempts FOR SELECT USING (
    student_id = auth.uid() OR 
    EXISTS (
        SELECT 1 FROM public.exams e 
        JOIN public.modules m ON e.module_id = m.id
        WHERE e.id = exam_id 
        AND public.is_course_instructor(m.course_id)
    )
);
CREATE POLICY "Students can create own attempts" ON public.exam_attempts FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Students can update own attempts" ON public.exam_attempts FOR UPDATE USING (student_id = auth.uid());

-- EXAM ANSWERS POLICIES
CREATE POLICY "Students can manage own answers" ON public.exam_answers FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.exam_attempts ea 
        WHERE ea.id = attempt_id 
        AND ea.student_id = auth.uid()
    )
);

-- COURSE COMPLETIONS POLICIES
CREATE POLICY "Users can view completions" ON public.course_completions FOR SELECT USING (
    student_id = auth.uid() OR public.is_course_instructor(course_id) OR NOT hidden
);
CREATE POLICY "Students can create own completions" ON public.course_completions FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Instructors can manage completions" ON public.course_completions FOR ALL USING (public.is_course_instructor(course_id));

-- NOTIFICATIONS POLICIES
CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (recipient_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (recipient_id = auth.uid());
CREATE POLICY "System can create notifications" ON public.notifications FOR INSERT WITH CHECK (true);

-- COURSE TIMERS POLICIES
CREATE POLICY "Students can view own timers" ON public.course_timers FOR SELECT USING (
    student_id = auth.uid() OR public.is_course_instructor(course_id)
);
CREATE POLICY "Students can manage own timers" ON public.course_timers FOR ALL USING (student_id = auth.uid());

-- SYSTEM SETTINGS POLICIES
CREATE POLICY "Admins can manage system settings" ON public.system_settings FOR ALL USING (public.is_admin());
CREATE POLICY "Users can read system settings" ON public.system_settings FOR SELECT USING (true);

-- ============================================
-- TRIGGERS AND FUNCTIONS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON public.modules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_exams_updated_at BEFORE UPDATE ON public.exams FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_live_classes_updated_at BEFORE UPDATE ON public.live_classes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_course_assignments_updated_at BEFORE UPDATE ON public.course_assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_lesson_progress_updated_at BEFORE UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_exam_attempts_updated_at BEFORE UPDATE ON public.exam_attempts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_course_completions_updated_at BEFORE UPDATE ON public.course_completions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_course_timers_updated_at BEFORE UPDATE ON public.course_timers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON public.system_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to automatically create user profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
        NEW.email,
        'student'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile when user signs up
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to calculate course progress
CREATE OR REPLACE FUNCTION public.calculate_course_progress(course_uuid UUID, student_uuid UUID)
RETURNS DECIMAL(5,2) AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to update assignment status based on expiry
CREATE OR REPLACE FUNCTION public.update_expired_assignments()
RETURNS void AS $$
BEGIN
    UPDATE public.course_assignments
    SET status = 'expired', updated_at = NOW()
    WHERE status = 'active' 
    AND expires_at IS NOT NULL 
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_profiles_email ON public.profiles(email);
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_courses_instructor ON public.courses(instructor_id);
CREATE INDEX idx_courses_published ON public.courses(published);
CREATE INDEX idx_modules_course ON public.modules(course_id);
CREATE INDEX idx_lessons_module ON public.lessons(module_id);
CREATE INDEX idx_exams_module ON public.exams(module_id);
CREATE INDEX idx_exam_questions_exam ON public.exam_questions(exam_id);
CREATE INDEX idx_live_classes_course ON public.live_classes(course_id);
CREATE INDEX idx_course_assignments_course ON public.course_assignments(course_id);
CREATE INDEX idx_course_assignments_student ON public.course_assignments(student_id);
CREATE INDEX idx_course_assignments_status ON public.course_assignments(status);
CREATE INDEX idx_lesson_progress_lesson ON public.lesson_progress(lesson_id);
CREATE INDEX idx_lesson_progress_student ON public.lesson_progress(student_id);
CREATE INDEX idx_exam_attempts_exam ON public.exam_attempts(exam_id);
CREATE INDEX idx_exam_attempts_student ON public.exam_attempts(student_id);
CREATE INDEX idx_exam_answers_attempt ON public.exam_answers(attempt_id);
CREATE INDEX idx_course_completions_course ON public.course_completions(course_id);
CREATE INDEX idx_course_completions_student ON public.course_completions(student_id);
CREATE INDEX idx_notifications_recipient ON public.notifications(recipient_id);
CREATE INDEX idx_notifications_read ON public.notifications(read);
CREATE INDEX idx_course_timers_course ON public.course_timers(course_id);
CREATE INDEX idx_course_timers_student ON public.course_timers(student_id);

-- ============================================
-- INITIAL SYSTEM SETTINGS
-- ============================================
INSERT INTO public.system_settings (key, value, description) VALUES
('maintenance_mode', 'false', 'Enable/disable maintenance mode'),
('registration_enabled', 'true', 'Enable/disable user registration'),
('default_assignment_duration', '{"amount": 30, "unit": "days"}', 'Default assignment duration for new assignments'),
('notification_settings', '{"email_enabled": true, "push_enabled": true}', 'Global notification settings'),
('exam_settings', '{"max_attempts": 3, "time_limit_enabled": true}', 'Default exam settings');

-- ============================================
-- ENABLE REALTIME FOR NOTIFICATIONS
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lesson_progress;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_completions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_assignments;