
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useSupabaseModules = () => {
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchModules = async (courseId: string) => {
    if (!courseId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (error) throw error;
      setModules(data || []);
    } catch (error) {
      console.error('Error fetching modules:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los módulos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createModule = async (moduleData: any) => {
    try {
      const { data, error } = await supabase
        .from('modules')
        .insert(moduleData)
        .select()
        .single();

      if (error) throw error;
      
      setModules(prev => [...prev, data]);
      toast({
        title: "Éxito",
        description: "Módulo creado exitosamente",
      });
      
      return { data, error: null };
    } catch (error) {
      console.error('Error creating module:', error);
      toast({
        title: "Error",
        description: "No se pudo crear el módulo",
        variant: "destructive",
      });
      return { data: null, error };
    }
  };

  const updateModule = async (moduleId: string, updates: any) => {
    try {
      const { data, error } = await supabase
        .from('modules')
        .update(updates)
        .eq('id', moduleId)
        .select()
        .single();

      if (error) throw error;
      
      setModules(prev => prev.map(mod => mod.id === moduleId ? data : mod));
      return { data, error: null };
    } catch (error) {
      console.error('Error updating module:', error);
      return { data: null, error };
    }
  };

  const deleteModule = async (moduleId: string) => {
    try {
      const { error } = await supabase
        .from('modules')
        .delete()
        .eq('id', moduleId);

      if (error) throw error;
      
      setModules(prev => prev.filter(mod => mod.id !== moduleId));
      toast({
        title: "Éxito",
        description: "Módulo eliminado exitosamente",
      });
      
      return { error: null };
    } catch (error) {
      console.error('Error deleting module:', error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el módulo",
        variant: "destructive",
      });
      return { error };
    }
  };

  return {
    modules,
    loading,
    fetchModules,
    createModule,
    updateModule,
    deleteModule,
  };
};
