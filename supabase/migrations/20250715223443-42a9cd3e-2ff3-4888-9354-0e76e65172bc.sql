-- Crear registros iniciales en course_timers para todas las asignaciones existentes
-- Esto poblará la tabla con datos base para todos los usuarios que tienen asignaciones

INSERT INTO public.course_timers (student_id, course_id, total_time, last_activity)
SELECT DISTINCT 
    ca.student_id,
    ca.course_id,
    0 as total_time,
    NOW() as last_activity
FROM public.course_assignments ca
WHERE NOT EXISTS (
    SELECT 1 FROM public.course_timers ct 
    WHERE ct.student_id = ca.student_id 
    AND ct.course_id = ca.course_id
)
AND ca.status IN ('active', 'completed');

-- Verificar cuántos registros se crearon
-- Esta query mostrará el resultado después de la inserción