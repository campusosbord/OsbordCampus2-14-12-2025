-- Drop and recreate the function with proper return type
DROP FUNCTION IF EXISTS public.get_current_user_role() CASCADE;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS public.app_role
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$$;

-- Update all existing functions to use secure search_path
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    RETURN public.is_admin_secure();
END;
$$;

CREATE OR REPLACE FUNCTION public.is_instructor()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    RETURN public.is_instructor_secure();
END;
$$;

-- Add input validation for critical functions
CREATE OR REPLACE FUNCTION public.is_course_instructor(course_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    -- Input validation
    IF course_uuid IS NULL OR auth.uid() IS NULL THEN
        RETURN false;
    END IF;
    
    RETURN (
        SELECT COUNT(*) > 0 
        FROM public.courses 
        WHERE id = course_uuid 
        AND instructor_id = auth.uid()
    ) OR public.is_admin_secure();
END;
$$;

CREATE OR REPLACE FUNCTION public.is_enrolled_in_course(course_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    -- Input validation
    IF course_uuid IS NULL OR auth.uid() IS NULL THEN
        RETURN false;
    END IF;
    
    -- PRIORITY 1: Admins have unconditional access to all courses
    IF public.is_admin_secure() THEN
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
$$;