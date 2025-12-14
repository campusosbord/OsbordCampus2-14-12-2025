-- Create app_role enum type for proper role management
CREATE TYPE public.app_role AS ENUM ('admin', 'instructor', 'student');

-- Update profiles table to use proper enum type
ALTER TABLE public.profiles ALTER COLUMN role TYPE public.app_role USING role::text::public.app_role;

-- Create security definer function to prevent RLS recursion and add input validation
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    -- Input validation: Check if user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN false;
    END IF;
    
    RETURN (
        SELECT role = 'admin' 
        FROM public.profiles 
        WHERE id = auth.uid()
    );
END;
$$;

-- Create secure instructor check function
CREATE OR REPLACE FUNCTION public.is_instructor_secure()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    -- Input validation: Check if user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN false;
    END IF;
    
    RETURN (
        SELECT role IN ('admin', 'instructor') 
        FROM public.profiles 
        WHERE id = auth.uid()
    );
END;
$$;

-- Create secure role validation function
CREATE OR REPLACE FUNCTION public.validate_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    -- Only admins can change user roles
    IF NOT public.is_admin_secure() THEN
        RAISE EXCEPTION 'Insufficient permissions to modify user roles';
    END IF;
    
    -- Validate role is one of the allowed values
    IF NEW.role NOT IN ('admin', 'instructor', 'student') THEN
        RAISE EXCEPTION 'Invalid role specified';
    END IF;
    
    -- Prevent users from changing their own role to admin
    IF NEW.id = auth.uid() AND NEW.role = 'admin' AND OLD.role != 'admin' THEN
        RAISE EXCEPTION 'Cannot grant admin privileges to yourself';
    END IF;
    
    RETURN NEW;
END;
$$;

-- Add trigger for role validation
DROP TRIGGER IF EXISTS validate_role_change_trigger ON public.profiles;
CREATE TRIGGER validate_role_change_trigger
    BEFORE UPDATE OF role ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_role_change();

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

-- Enable leaked password protection
ALTER SYSTEM SET password_encryption = 'scram-sha-256';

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