
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface CourseTimer {
  id: string;
  student_id: string;
  course_id: string;
  total_time: number;
  last_activity: string;
  created_at: string;
  updated_at: string;
}

export const useSupabaseCourseTimers = () => {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const getCourseTimer = useCallback(async (courseId: string): Promise<CourseTimer | null> => {
    if (!user?.id || !courseId) return null;

    try {
      const { data, error } = await supabase
        .from('course_timers')
        .select('*')
        .eq('course_id', courseId)
        .eq('student_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching course timer:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getCourseTimer:', error);
      return null;
    }
  }, [user?.id]);

  const createCourseTimer = useCallback(async (courseId: string, initialTime: number = 0): Promise<CourseTimer | null> => {
    if (!user?.id || !courseId) return null;

    try {
      setLoading(true);
      
      // Validar y limpiar datos
      const validatedTime = Math.max(0, Math.floor(Number(initialTime) || 0));
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('course_timers')
        .insert({
          course_id: courseId,
          student_id: user.id,
          total_time: validatedTime,
          last_activity: now,
          created_at: now,
          updated_at: now
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating course timer:', error);
        return null;
      }

      console.log('✅ Course timer created successfully:', data);
      return data;
    } catch (error) {
      console.error('Error in createCourseTimer:', error);
      return null;
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const updateCourseTimer = useCallback(async (courseId: string, totalTime: number): Promise<boolean> => {
    if (!user?.id || !courseId) return false;

    try {
      // Validar y limpiar datos
      const validatedTime = Math.max(0, Math.floor(Number(totalTime) || 0));
      const now = new Date().toISOString();
      
      const { error } = await supabase
        .from('course_timers')
        .upsert({
          course_id: courseId,
          student_id: user.id,
          total_time: validatedTime,
          last_activity: now,
          updated_at: now
        }, {
          onConflict: 'course_id,student_id'
        });

      if (error) {
        console.error('Error updating course timer:', error);
        return false;
      }

      console.log('✅ Course timer updated successfully:', { courseId, totalTime: validatedTime });
      return true;
    } catch (error) {
      console.error('Error in updateCourseTimer:', error);
      return false;
    }
  }, [user?.id]);

  const syncLocalStorageWithSupabase = useCallback(async (courseId: string, localTime: number): Promise<number> => {
    if (!user?.id || !courseId) return localTime;

    try {
      // Validar tiempo local
      const validatedLocalTime = Math.max(0, Math.floor(Number(localTime) || 0));
      
      // Obtener timer existente
      const existingTimer = await getCourseTimer(courseId);
      
      if (existingTimer) {
        // Combinar tiempos: usar el mayor
        const supabaseTime = Math.max(0, Math.floor(Number(existingTimer.total_time) || 0));
        const combinedTime = Math.max(supabaseTime, validatedLocalTime);
        
        // Actualizar con tiempo combinado
        const success = await updateCourseTimer(courseId, combinedTime);
        if (success) {
          console.log('✅ Timer synced successfully:', { courseId, localTime: validatedLocalTime, supabaseTime, combinedTime });
          return combinedTime;
        } else {
          console.error('❌ Failed to sync timer, using local time');
          return validatedLocalTime;
        }
      } else {
        // Crear nuevo timer
        const newTimer = await createCourseTimer(courseId, validatedLocalTime);
        if (newTimer) {
          console.log('✅ New timer created and synced:', { courseId, localTime: validatedLocalTime });
          return validatedLocalTime;
        } else {
          console.error('❌ Failed to create new timer, using local time');
          return validatedLocalTime;
        }
      }
    } catch (error) {
      console.error('Error in syncLocalStorageWithSupabase:', error);
      return localTime;
    }
  }, [user?.id, getCourseTimer, createCourseTimer, updateCourseTimer]);

  const ensureTimerExists = useCallback(async (courseId: string): Promise<CourseTimer | null> => {
    if (!user?.id || !courseId) return null;

    try {
      let timer = await getCourseTimer(courseId);
      
      if (!timer) {
        // Crear timer si no existe
        timer = await createCourseTimer(courseId, 0);
        if (timer) {
          console.log('✅ Timer created as it did not exist:', { courseId });
        }
      }
      
      return timer;
    } catch (error) {
      console.error('Error ensuring timer exists:', error);
      return null;
    }
  }, [user?.id, getCourseTimer, createCourseTimer]);

  return {
    loading,
    getCourseTimer,
    createCourseTimer,
    updateCourseTimer,
    syncLocalStorageWithSupabase,
    ensureTimerExists
  };
};
