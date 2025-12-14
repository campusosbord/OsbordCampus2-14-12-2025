
import { useEffect } from 'react';

/**
 * Hook para deshabilitar temporalmente el scroll automático
 */
export const useGlobalScrollDisable = (shouldDisable: boolean, duration: number = 500) => {
  useEffect(() => {
    if (shouldDisable) {
      // Deshabilitar scroll automático
      window.LMS_DISABLE_AUTO_SCROLL = true;
      
      // Función para prevenir scroll programático
      const originalScrollTo = window.scrollTo;
      const originalScrollBy = window.scrollBy;
      
      // Interceptar todas las llamadas a scrollTo y scrollBy
      window.scrollTo = function(options: ScrollToOptions | number, y?: number) {
        // Si es llamada con parámetros de número
        if (typeof options === 'number') {
          return; // No hacer nada
        }
        // Si es llamada con objeto options
        if (typeof options === 'object' && options.top !== undefined) {
          return; // No hacer nada
        }
        // Llamar función original para otros casos
        return originalScrollTo.call(this, options, y);
      };
      
      window.scrollBy = function(options: ScrollToOptions | number, y?: number) {
        return; // No hacer nada
      };
      
      // Restaurar funciones originales después del tiempo especificado
      const timeoutId = setTimeout(() => {
        window.scrollTo = originalScrollTo;
        window.scrollBy = originalScrollBy;
        window.LMS_DISABLE_AUTO_SCROLL = false;
      }, duration);
      
      return () => {
        clearTimeout(timeoutId);
        window.scrollTo = originalScrollTo;
        window.scrollBy = originalScrollBy;
        window.LMS_DISABLE_AUTO_SCROLL = false;
      };
    }
  }, [shouldDisable, duration]);
};
