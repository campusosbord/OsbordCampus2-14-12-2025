import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  estimated_return?: string | null;
}

export const useMaintenanceMode = () => {
  const [maintenanceMode, setMaintenanceMode] = useState<MaintenanceConfig>({
    enabled: false,
    message: 'Estamos trabajando para mejorar tu experiencia. Pronto estaremos de vuelta.',
    estimated_return: null
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMaintenanceMode = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error: fetchError } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'maintenance_mode')
        .maybeSingle();

      if (fetchError) {
        throw fetchError;
      }

      if (data?.value && typeof data.value === 'object') {
        const config = data.value as any;
        setMaintenanceMode({
          enabled: config.enabled || false,
          message: config.message || 'Estamos trabajando para mejorar tu experiencia. Pronto estaremos de vuelta.',
          estimated_return: config.estimated_return || null
        });
      }
    } catch (err: any) {
      console.error('Error fetching maintenance mode:', err);
      setError(err.message || 'Error al cargar el modo de mantenimiento');
    } finally {
      setLoading(false);
    }
  };

  const updateMaintenanceMode = async (config: Partial<MaintenanceConfig>) => {
    try {
      setError(null);
      
      const updatedConfig = { ...maintenanceMode, ...config };
      
      const { error: updateError } = await supabase
        .from('system_settings')
        .update({
          value: updatedConfig,
          updated_at: new Date().toISOString()
        })
        .eq('key', 'maintenance_mode');

      if (updateError) {
        throw updateError;
      }

      setMaintenanceMode(updatedConfig);
      
      // Show success message
      if (config.enabled !== undefined) {
        toast.success(
          config.enabled 
            ? 'Modo de mantenimiento activado' 
            : 'Modo de mantenimiento desactivado'
        );
      }
      
      return true;
    } catch (err: any) {
      console.error('Error updating maintenance mode:', err);
      const errorMessage = err.message || 'Error al actualizar el modo de mantenimiento';
      setError(errorMessage);
      toast.error(errorMessage);
      return false;
    }
  };

  const toggleMaintenanceMode = async () => {
    return updateMaintenanceMode({ enabled: !maintenanceMode.enabled });
  };

  useEffect(() => {
    fetchMaintenanceMode();

    // Set up real-time subscription for maintenance mode changes
    const channel = supabase
      .channel('system-settings-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'system_settings',
          filter: 'key=eq.maintenance_mode'
        },
        (payload) => {
          console.log('Maintenance mode updated:', payload);
          if (payload.new?.value && typeof payload.new.value === 'object') {
            const config = payload.new.value as any;
            setMaintenanceMode({
              enabled: config.enabled || false,
              message: config.message || 'Estamos trabajando para mejorar tu experiencia. Pronto estaremos de vuelta.',
              estimated_return: config.estimated_return || null
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    maintenanceMode,
    loading,
    error,
    updateMaintenanceMode,
    toggleMaintenanceMode,
    refetch: fetchMaintenanceMode
  };
};