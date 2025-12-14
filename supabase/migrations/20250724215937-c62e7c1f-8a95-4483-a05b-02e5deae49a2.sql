-- Fix the role column type conversion issue
ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;
ALTER TABLE public.profiles ALTER COLUMN role TYPE text;

-- Create app_role enum type for proper role management
DROP TYPE IF EXISTS public.app_role CASCADE;
CREATE TYPE public.app_role AS ENUM ('admin', 'instructor', 'student');

-- Update profiles table to use proper enum type with explicit casting
ALTER TABLE public.profiles ALTER COLUMN role TYPE public.app_role USING role::public.app_role;
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'student'::public.app_role;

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