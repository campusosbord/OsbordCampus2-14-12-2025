-- Primero, revisar y corregir la función validate_role_change para evitar conflictos
DROP TRIGGER IF EXISTS validate_role_change_trigger ON public.profiles;
DROP FUNCTION IF EXISTS public.validate_role_change();

-- Crear una función más robusta que permita operaciones del service role sin problemas
CREATE OR REPLACE FUNCTION public.validate_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
    -- CRÍTICO: Permitir operaciones cuando auth.uid() es NULL (operaciones de service role/dashboard)
    -- Esto incluye importaciones y operaciones administrativas desde edge functions
    IF auth.uid() IS NULL THEN
        -- Log para debugging
        RAISE NOTICE 'Role change allowed: Service role operation (auth.uid() is NULL)';
        
        -- Validar que el rol sea uno de los valores permitidos
        IF NEW.role NOT IN ('admin', 'instructor', 'student') THEN
            RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
        END IF;
        
        RETURN NEW;
    END IF;
    
    -- Para usuarios autenticados, solo admins pueden cambiar roles de otros usuarios
    IF NOT public.is_admin_secure() THEN
        RAISE EXCEPTION 'Insufficient permissions to modify user roles. Only admins can change roles.';
    END IF;
    
    -- Validar que el rol sea uno de los valores permitidos
    IF NEW.role NOT IN ('admin', 'instructor', 'student') THEN
        RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
    END IF;
    
    -- Prevenir que usuarios cambien su propio rol a admin (medida de seguridad)
    IF NEW.id = auth.uid() AND NEW.role = 'admin' AND OLD.role != 'admin' THEN
        RAISE EXCEPTION 'Cannot grant admin privileges to yourself';
    END IF;
    
    -- Log para debugging
    RAISE NOTICE 'Role change allowed: Admin user % changing role for user % from % to %', 
        auth.uid(), NEW.id, OLD.role, NEW.role;
    
    RETURN NEW;
END;
$$;

-- Recrear el trigger
CREATE TRIGGER validate_role_change_trigger
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    WHEN (OLD.role IS DISTINCT FROM NEW.role)
    EXECUTE FUNCTION public.validate_role_change();

-- Crear una función auxiliar para crear perfiles durante importaciones que bypasee completamente RLS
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
    new_profile RECORD;
    existing_profile RECORD;
BEGIN
    -- Validar inputs
    IF user_id IS NULL OR user_name IS NULL OR user_email IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Missing required parameters',
            'code', 'MISSING_PARAMS'
        );
    END IF;
    
    -- Verificar si el perfil ya existe
    SELECT * INTO existing_profile FROM public.profiles WHERE id = user_id;
    
    IF existing_profile IS NOT NULL THEN
        -- Si existe, actualizar en lugar de crear
        UPDATE public.profiles 
        SET name = user_name, email = user_email, role = user_role, updated_at = NOW()
        WHERE id = user_id
        RETURNING * INTO new_profile;
        
        RETURN jsonb_build_object(
            'success', true,
            'profile', row_to_json(new_profile),
            'message', 'Profile updated successfully',
            'operation', 'update'
        );
    ELSE
        -- Crear nuevo perfil
        INSERT INTO public.profiles (id, name, email, role)
        VALUES (user_id, user_name, user_email, user_role)
        RETURNING * INTO new_profile;
        
        RETURN jsonb_build_object(
            'success', true,
            'profile', row_to_json(new_profile),
            'message', 'Profile created successfully',
            'operation', 'create'
        );
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'code', 'PROFILE_OPERATION_ERROR'
        );
END;
$$;