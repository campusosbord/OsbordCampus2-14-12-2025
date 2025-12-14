
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { devLog } from '@/utils/logger';

export const useSupabaseLiveClasses = () => {
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLiveClasses = async (moduleId: string) => {
    if (!moduleId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_classes')
        .select('*')
        .eq('module_id', moduleId)
        .order('order_index');

      if (error) throw error;
      setLiveClasses(data || []);
      devLog.success('Live classes fetched successfully', { moduleId, count: data?.length });
    } catch (error) {
      devLog.error('Error fetching live classes:', error);
      toast.error('No se pudieron cargar las clases en vivo');
    } finally {
      setLoading(false);
    }
  };

  const createLiveClass = async (liveClassData: any) => {
    try {
      const { data, error } = await supabase
        .from('live_classes')
        .insert(liveClassData)
        .select()
        .single();

      if (error) throw error;
      
      setLiveClasses(prev => [...prev, data]);
      toast.success('Clase en vivo creada exitosamente');
      devLog.success('Live class created successfully', { id: data.id });
      
      return { data, error: null };
    } catch (error) {
      devLog.error('Error creating live class:', error);
      toast.error('No se pudo crear la clase en vivo');
      return { data: null, error };
    }
  };

  const updateLiveClass = async (liveClassId: string, updates: any) => {
    try {
      const { data, error } = await supabase
        .from('live_classes')
        .update(updates)
        .eq('id', liveClassId)
        .select()
        .single();

      if (error) throw error;
      
      setLiveClasses(prev => prev.map(liveClass => 
        liveClass.id === liveClassId ? data : liveClass
      ));
      devLog.success('Live class updated successfully', { id: liveClassId });
      return { data, error: null };
    } catch (error) {
      devLog.error('Error updating live class:', error);
      return { data: null, error };
    }
  };

  const deleteLiveClass = async (liveClassId: string) => {
    try {
      const { error } = await supabase
        .from('live_classes')
        .delete()
        .eq('id', liveClassId);

      if (error) throw error;
      
      setLiveClasses(prev => prev.filter(liveClass => liveClass.id !== liveClassId));
      devLog.success('Live class deleted successfully', { id: liveClassId });
      
      return { error: null };
    } catch (error) {
      devLog.error('Error deleting live class:', error);
      return { error };
    }
  };

  return {
    liveClasses,
    loading,
    fetchLiveClasses,
    createLiveClass,
    updateLiveClass,
    deleteLiveClass,
  };
};
