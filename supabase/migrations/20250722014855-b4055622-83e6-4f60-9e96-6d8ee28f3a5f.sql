
-- Insertar la configuración del modo de mantenimiento en system_settings
INSERT INTO public.system_settings (key, value, description)
VALUES (
  'maintenance_mode',
  '{"enabled": false, "message": "Estamos trabajando para mejorar tu experiencia. Pronto estaremos de vuelta.", "estimated_return": null}',
  'Configuración del modo de mantenimiento del sistema'
)
ON CONFLICT (key) DO NOTHING;
