-- Ensure the validate_role_change function is correctly configured
-- and handles both dashboard and application role changes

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

-- Ensure the trigger is properly attached
DROP TRIGGER IF EXISTS validate_role_change_trigger ON public.profiles;

CREATE TRIGGER validate_role_change_trigger
    BEFORE UPDATE OF role ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_role_change();

-- Add a function to help with user creation from the admin panel
CREATE OR REPLACE FUNCTION public.admin_create_user_profile(
    user_id UUID,
    user_name TEXT,
    user_email TEXT,
    user_role app_role DEFAULT 'student'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
    result JSONB;
    new_profile RECORD;
BEGIN
    -- Validate inputs
    IF user_id IS NULL OR user_name IS NULL OR user_email IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Missing required parameters',
            'code', 'MISSING_PARAMS'
        );
    END IF;
    
    -- Check if profile already exists
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = user_id) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Profile already exists for this user',
            'code', 'PROFILE_EXISTS'
        );
    END IF;
    
    -- Create the profile
    INSERT INTO public.profiles (id, name, email, role)
    VALUES (user_id, user_name, user_email, user_role)
    RETURNING * INTO new_profile;
    
    -- Return success response
    RETURN jsonb_build_object(
        'success', true,
        'profile', row_to_json(new_profile),
        'message', 'Profile created successfully'
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'code', 'PROFILE_CREATE_ERROR'
        );
END;
$$;