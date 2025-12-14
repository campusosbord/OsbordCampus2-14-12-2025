
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useSupabaseExamAttempts = () => {
  const [loading, setLoading] = useState(false);

  const getExistingAttempt = async (examId: string, studentId: string, attemptNumber: number) => {
    try {
      const { data, error } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('exam_id', examId)
        .eq('student_id', studentId)
        .eq('attempt_number', attemptNumber)
        .eq('status', 'in_progress')
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error('Error getting existing attempt:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in getExistingAttempt:', error);
      return { data: null, error };
    }
  };

  const createAttempt = async (examId: string, attemptNumber: number) => {
    try {
      setLoading(true);
      
      const { data: userData, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('Error getting user:', userError);
        throw new Error('Error de autenticación');
      }

      if (!userData.user) {
        console.error('No user found');
        throw new Error('Usuario no autenticado');
      }

      // Primero verificar si ya existe un intento activo
      const { data: existingAttempt } = await getExistingAttempt(examId, userData.user.id, attemptNumber);
      
      if (existingAttempt) {
        console.log('Existing attempt found, returning it:', existingAttempt.id);
        return { data: existingAttempt, error: null };
      }

      // Si no existe, crear uno nuevo
      const { data, error } = await supabase
        .from('exam_attempts')
        .insert({
          exam_id: examId,
          student_id: userData.user.id,
          attempt_number: attemptNumber,
          status: 'in_progress',
          started_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating exam attempt:', error);
        throw error;
      }

      console.log('New attempt created:', data.id);
      return { data, error: null };
    } catch (error) {
      console.error('Error in createAttempt:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al iniciar el examen';
      toast.error(errorMessage);
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const updateAttempt = async (attemptId: string, updates: {
    score?: number;
    percentage?: number;
    status?: 'in_progress' | 'completed' | 'abandoned';
    completed_at?: string;
    time_remaining?: number;
  }) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('exam_attempts')
        .update(updates)
        .eq('id', attemptId)
        .select()
        .single();

      if (error) {
        console.error('Error updating exam attempt:', error);
        throw error;
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in updateAttempt:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al actualizar el examen';
      return { data: null, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const updateTimeRemaining = async (attemptId: string, timeRemaining: number) => {
    try {
      const { error } = await supabase.rpc('update_exam_heartbeat', {
        attempt_id: attemptId,
        remaining_seconds: timeRemaining
      });

      if (error) {
        console.error('Error updating time remaining:', error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error('Error in updateTimeRemaining:', error);
      return { error };
    }
  };

  // Función para obtener tiempo restante desde BD (fuente de verdad)
  const getRemainingTime = async (attemptId: string) => {
    try {
      const { data, error } = await supabase.rpc('calculate_remaining_time', {
        attempt_id: attemptId
      });

      if (error) {
        console.error('Error getting remaining time:', error);
        return { data: 0, error };
      }

      return { data: data || 0, error: null };
    } catch (error) {
      console.error('Error in getRemainingTime:', error);
      return { data: 0, error };
    }
  };

  const getTimeRemaining = async (attemptId: string) => {
    try {
      const { data, error } = await supabase.rpc('calculate_remaining_time', {
        attempt_id: attemptId
      });

      if (error) {
        console.error('Error getting time remaining:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in getTimeRemaining:', error);
      return { data: null, error };
    }
  };

  const isAttemptExpired = async (attemptId: string) => {
    try {
      const { data, error } = await supabase.rpc('is_exam_attempt_expired', {
        attempt_id: attemptId
      });

      if (error) {
        console.error('Error checking if attempt expired:', error);
        return { data: false, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in isAttemptExpired:', error);
      return { data: false, error };
    }
  };

  const getAttempts = async (examId: string, studentId?: string) => {
    try {
      setLoading(true);
      let userId = studentId;
      
      if (!userId) {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || !userData.user) {
          console.error('Error getting user for getAttempts:', userError);
          throw new Error('Error de autenticación');
        }
        userId = userData.user.id;
      }
      
      const { data, error } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('exam_id', examId)
        .eq('student_id', userId)
        .order('attempt_number', { ascending: true });

      if (error) {
        console.error('Error fetching exam attempts:', error);
        throw error;
      }
      
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error in getAttempts:', error);
      return { data: [], error };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    createAttempt,
    updateAttempt,
    updateTimeRemaining,
    getRemainingTime,
    getTimeRemaining,
    isAttemptExpired,
    getAttempts,
    getExistingAttempt,
  };
};
