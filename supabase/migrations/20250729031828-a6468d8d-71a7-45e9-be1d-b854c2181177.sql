-- Mejorar la función admin_create_user_profile_safe para manejar mejor los duplicados
CREATE OR REPLACE FUNCTION public.admin_create_user_profile_safe(
    user_id uuid, 
    user_name text, 
    user_email text, 
    user_role app_role DEFAULT 'student'::app_role
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    result JSONB;
    existing_profile RECORD;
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
    SELECT * INTO existing_profile FROM public.profiles WHERE id = user_id;
    
    IF FOUND THEN
        -- Profile already exists, return it
        RETURN jsonb_build_object(
            'success', true,
            'profile', row_to_json(existing_profile),
            'operation', 'found_existing',
            'message', 'Profile already exists'
        );
    END IF;
    
    -- Try to create the profile with conflict handling
    BEGIN
        INSERT INTO public.profiles (id, name, email, role)
        VALUES (user_id, user_name, user_email, user_role)
        ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            role = EXCLUDED.role,
            updated_at = NOW()
        RETURNING * INTO new_profile;
        
        -- Return success response
        RETURN jsonb_build_object(
            'success', true,
            'profile', row_to_json(new_profile),
            'operation', 'created_or_updated',
            'message', 'Profile created or updated successfully'
        );
        
    EXCEPTION
        WHEN OTHERS THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', SQLERRM,
                'code', 'PROFILE_OPERATION_ERROR'
            );
    END;
END;
$$;