
import { useEffect, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

interface UseAutoSaveOptions {
  data: any;
  onSave: () => void;
  delay?: number;
  enabled?: boolean;
  detectTyping?: boolean;
}

export const useAutoSave = ({ 
  data, 
  onSave, 
  delay = 500, // Reduced from 600000ms to 500ms (0.5 seconds)
  enabled = true,
  detectTyping = true 
}: UseAutoSaveOptions) => {
  const { toast } = useToast();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedRef = useRef<string>('');
  const isTypingRef = useRef<boolean>(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Función optimizada para detectar cambios reales
  const hasRealChanges = useCallback((currentData: string, lastSaved: string) => {
    if (currentData === lastSaved) return false;
    
    // Ignorar cambios menores como espacios adicionales al final
    const cleanCurrent = currentData.trim();
    const cleanLast = lastSaved.trim();
    
    return cleanCurrent !== cleanLast && cleanCurrent.length > 0;
  }, []);

  // Función para manejar el autoguardado con debouncing inteligente
  const scheduleAutoSave = useCallback(() => {
    if (!enabled) return;

    const currentData = JSON.stringify(data);
    
    if (!hasRealChanges(currentData, lastSavedRef.current)) {
      return;
    }

    // Limpiar timeout anterior
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Si el usuario está escribiendo y la detección está habilitada, esperar un poco más
    const saveDelay = (detectTyping && isTypingRef.current) ? delay * 2 : delay;

    timeoutRef.current = setTimeout(() => {
      if (enabled && (!detectTyping || !isTypingRef.current)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('Auto-guardado programado ejecutado');
        }
        onSave();
        lastSavedRef.current = currentData;
        
        // Toast más discreto
        toast({
          title: "Guardado automático",
          description: "Cambios guardados",
          duration: 1000, // Reduced duration
        });
      }
    }, saveDelay);
  }, [data, onSave, delay, enabled, toast, hasRealChanges, detectTyping]);

  // Detectar cuando el usuario está escribiendo (solo si está habilitado)
  useEffect(() => {
    if (!detectTyping) return;

    const handleKeyPress = () => {
      isTypingRef.current = true;
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Reduced from 5 seconds to 2 seconds
      typingTimeoutRef.current = setTimeout(() => {
        isTypingRef.current = false;
      }, 2000);
    };

    document.addEventListener('keydown', handleKeyPress);
    
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [detectTyping]);

  useEffect(() => {
    scheduleAutoSave();

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [scheduleAutoSave]);

  const saveNow = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Guardado manual ejecutado');
    }
    onSave();
    lastSavedRef.current = JSON.stringify(data);
    
    toast({
      title: "Guardado manual",
      description: "Cambios guardados exitosamente",
    });
  }, [data, onSave, toast]);

  const cancelAutoSave = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return { saveNow, cancelAutoSave };
};
