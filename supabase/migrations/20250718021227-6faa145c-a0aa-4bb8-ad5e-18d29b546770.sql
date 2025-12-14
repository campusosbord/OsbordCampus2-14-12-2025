-- Actualizar políticas RLS para que instructores puedan ver perfiles de estudiantes asignados
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Política para que todos puedan ver perfiles básicos
CREATE POLICY "Users can view all profiles"
ON public.profiles
FOR SELECT
USING (true);

-- Política adicional para instructores para ver detalles de sus estudiantes asignados
CREATE POLICY "Instructors can view assigned student profiles"
ON public.profiles
FOR SELECT
USING (
  -- Si el usuario actual es instructor o admin
  (public.get_current_user_role() IN ('instructor', 'admin'))
  OR
  -- O si está viendo su propio perfil
  (auth.uid() = id)
  OR
  -- O si es un estudiante que tiene asignaciones con el instructor actual
  (
    public.get_current_user_role() = 'instructor'
    AND EXISTS (
      SELECT 1 
      FROM public.course_assignments ca
      JOIN public.courses c ON ca.course_id = c.id
      WHERE ca.student_id = profiles.id
      AND c.instructor_id = auth.uid()
    )
  )
);