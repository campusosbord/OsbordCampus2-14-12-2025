-- Fix the validate_role_change function to properly handle Supabase dashboard operations
-- and maintain security for application users

CREATE OR REPLACE FUNCTION public.validate_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = 'public'
AS $$
BEGIN
    -- Allow operations when auth.uid() is NULL (Supabase dashboard/service role operations)
    IF auth.uid() IS NULL THEN
        -- Log for debugging
        RAISE NOTICE 'Role change allowed: Service role operation (auth.uid() is NULL)';
        
        -- Validate role is one of the allowed values
        IF NEW.role NOT IN ('admin', 'instructor', 'student') THEN
            RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
        END IF;
        
        RETURN NEW;
    END IF;
    
    -- For authenticated users, only admins can change user roles
    IF NOT public.is_admin_secure() THEN
        RAISE EXCEPTION 'Insufficient permissions to modify user roles. Only admins can change roles.';
    END IF;
    
    -- Validate role is one of the allowed values
    IF NEW.role NOT IN ('admin', 'instructor', 'student') THEN
        RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
    END IF;
    
    -- Prevent users from changing their own role to admin (security measure)
    IF NEW.id = auth.uid() AND NEW.role = 'admin' AND OLD.role != 'admin' THEN
        RAISE EXCEPTION 'Cannot grant admin privileges to yourself';
    END IF;
    
    -- Log for debugging
    RAISE NOTICE 'Role change allowed: Admin user % changing role for user % from % to %', 
        auth.uid(), NEW.id, OLD.role, NEW.role;
    
    RETURN NEW;
END;
$$;

-- Ensure the trigger exists and is properly configured
DROP TRIGGER IF EXISTS validate_role_change_trigger ON public.profiles;

CREATE TRIGGER validate_role_change_trigger
    BEFORE UPDATE OF role ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_role_change();