import { Course, LiveClass } from "@/contexts/types";

/**
 * Obtiene la fecha y hora más lejana de todas las clases en vivo de un curso
 */
export const getLatestLiveClassDate = (course: Course): Date | null => {
  if (!course?.modules) return null;
  
  let latestDate: Date | null = null;
  
  course.modules.forEach(module => {
    if (module.liveClasses && module.liveClasses.length > 0) {
      module.liveClasses.forEach(liveClass => {
        const classDateTime = combineDateAndTime(liveClass.scheduledDate, liveClass.scheduledTime);
        
        if (!latestDate || classDateTime > latestDate) {
          latestDate = classDateTime;
        }
      });
    }
  });
  
  return latestDate;
};

/**
 * Combina una fecha y hora para crear un objeto Date completo
 */
export const combineDateAndTime = (date: Date, time: string): Date => {
  const combinedDate = new Date(date);
  const [hours, minutes] = time.split(':').map(Number);
  combinedDate.setHours(hours, minutes, 0, 0);
  return combinedDate;
};

/**
 * Verifica si ya pasó la fecha más lejana de las clases en vivo
 */
export const hasPassedLatestLiveClass = (course: Course): boolean => {
  const latestDate = getLatestLiveClassDate(course);
  if (!latestDate) return true; // Si no hay clases en vivo, no hay restricción
  
  return new Date() > latestDate;
};

/**
 * Obtiene el tiempo restante hasta la clase en vivo más lejana
 */
export const getTimeUntilLatestLiveClass = (course: Course): string | null => {
  const latestDate = getLatestLiveClassDate(course);
  if (!latestDate) return null;
  
  const now = new Date();
  if (now > latestDate) return null;
  
  const timeDiff = latestDate.getTime() - now.getTime();
  const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) {
    return `${days} día${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `${hours} hora${hours > 1 ? 's' : ''}`;
  } else {
    return 'menos de 1 hora';
  }
};

/**
 * Verifica si un curso tiene clases en vivo
 */
export const courseHasLiveClasses = (course: Course): boolean => {
  if (!course?.modules) return false;
  
  return course.modules.some(module => 
    module.liveClasses && module.liveClasses.length > 0
  );
};

/**
 * Formatea la fecha de la clase en vivo más lejana para mostrar al usuario
 */
export const formatLatestLiveClassDate = (course: Course): string | null => {
  const latestDate = getLatestLiveClassDate(course);
  if (!latestDate) return null;
  
  return latestDate.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};