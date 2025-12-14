-- Phase 1: Critical Role Management Security

-- 1. Update RLS policy for profiles to prevent self-role elevation
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile except role" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND 
  -- Prevent users from changing their own role
  (OLD.role = NEW.role OR public.is_admin_secure())
);

-- 2. Add specific policy for role changes by admins only
CREATE POLICY "Only admins can change user roles" 
ON public.profiles 
FOR UPDATE 
USING (public.is_admin_secure())
WITH CHECK (
  public.is_admin_secure() AND
  -- Prevent self-role elevation even for admins
  (auth.uid() != id OR OLD.role = NEW.role)
);

-- 3. Add trigger for role change validation and logging
CREATE OR REPLACE FUNCTION public.log_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Log all role change attempts
  INSERT INTO public.system_settings (key, value, description)
  VALUES (
    'security_log_' || extract(epoch from now())::text,
    jsonb_build_object(
      'event_type', 'role_change_attempt',
      'user_id', NEW.id,
      'old_role', OLD.role,
      'new_role', NEW.role,
      'changed_by', auth.uid(),
      'timestamp', now(),
      'success', true
    ),
    'Security audit log entry'
  );

  -- Additional validation beyond RLS
  IF OLD.role != NEW.role THEN
    -- Ensure only admins can change roles
    IF NOT public.is_admin_secure() THEN
      RAISE EXCEPTION 'Unauthorized role change attempt detected';
    END IF;
    
    -- Prevent self-role elevation even for admins
    IF auth.uid() = NEW.id AND NEW.role = 'admin' AND OLD.role != 'admin' THEN
      RAISE EXCEPTION 'Self-role elevation to admin is not permitted';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for role change validation
DROP TRIGGER IF EXISTS validate_and_log_role_changes ON public.profiles;
CREATE TRIGGER validate_and_log_role_changes
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  WHEN (OLD.role IS DISTINCT FROM NEW.role)
  EXECUTE FUNCTION public.log_role_changes();

-- 4. Add function to safely check if user can modify roles
CREATE OR REPLACE FUNCTION public.can_modify_user_role(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Only admins can modify roles
  IF NOT public.is_admin_secure() THEN
    RETURN false;
  END IF;
  
  -- Admins cannot modify their own role to prevent lockout
  IF auth.uid() = target_user_id THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$;