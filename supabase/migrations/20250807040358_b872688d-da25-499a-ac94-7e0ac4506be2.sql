
-- Limpiar duplicados en exam_attempts manteniendo solo el mejor resultado por examen/estudiante
WITH ranked_attempts AS (
  SELECT 
    id,
    exam_id,
    student_id,
    attempt_number,
    percentage,
    completed_at,
    ROW_NUMBER() OVER (
      PARTITION BY exam_id, student_id 
      ORDER BY 
        CASE WHEN status = 'completed' THEN 1 ELSE 2 END,
        percentage DESC NULLS LAST,
        completed_at DESC NULLS LAST
    ) as rn
  FROM public.exam_attempts
  WHERE status = 'completed'
),
duplicates_to_delete AS (
  SELECT id FROM ranked_attempts WHERE rn > 1
)
DELETE FROM public.exam_attempts 
WHERE id IN (SELECT id FROM duplicates_to_delete);

-- Limpiar duplicados en exam_answers relacionados con intentos eliminados
DELETE FROM public.exam_answers 
WHERE attempt_id NOT IN (SELECT id FROM public.exam_attempts);

-- Actualizar attempt_number para que sea secuencial por examen/estudiante
WITH numbered_attempts AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY exam_id, student_id 
      ORDER BY completed_at ASC NULLS LAST, created_at ASC
    ) as new_attempt_number
  FROM public.exam_attempts
)
UPDATE public.exam_attempts 
SET attempt_number = na.new_attempt_number
FROM numbered_attempts na
WHERE exam_attempts.id = na.id;

-- Agregar constraint para prevenir duplicados futuros (opcional, comentado por si causa problemas)
-- ALTER TABLE public.exam_attempts 
-- ADD CONSTRAINT unique_completed_exam_attempt 
-- EXCLUDE (exam_id WITH =, student_id WITH =) 
-- WHERE (status = 'completed');
