import { useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook que monitorea y actualiza automáticamente las asignaciones expiradas
 * Se ejecuta periódicamente para mantener los estados actualizados
 */
export const useAssignmentExpiryMonitor = () => {
  const { isAuthenticated } = useAuth();

  const updateExpiredAssignments = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 Ejecutando verificación de asignaciones expiradas...');
      
      const { error } = await supabase.rpc('update_expired_assignments');
      
      if (error) {
        console.error('Error al actualizar asignaciones expiradas:', error);
      } else {
        console.log('✅ Verificación de asignaciones expiradas completada');
      }
    } catch (error) {
      console.error('Error en verificación de asignaciones expiradas:', error);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Ejecutar verificación inmediata al cargar
    updateExpiredAssignments();

    // Configurar intervalo para verificar cada 2 minutos
    const interval = setInterval(updateExpiredAssignments, 120000);

    // También verificar cuando la pestaña regresa al foco
    const handleFocus = () => {
      updateExpiredAssignments();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isAuthenticated, updateExpiredAssignments]);

  return {
    updateExpiredAssignments
  };
};