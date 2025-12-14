/**
 * Utility functions for managing course interaction permissions
 * when courses are completed or assignments are expired
 */

export const shouldAllowCourseInteraction = (isCourseCompleted: boolean, isAssignmentExpired: boolean = false): boolean => {
  // Block interaction if assignment is expired (regardless of completion)
  if (isAssignmentExpired) return false;
  // Block interaction if course is completed (read-only mode)
  return !isCourseCompleted;
};

export const shouldAllowLessonCompletion = (isCourseCompleted: boolean, isAssignmentExpired: boolean = false): boolean => {
  // Block lesson completion if assignment is expired or course is completed
  return !isCourseCompleted && !isAssignmentExpired;
};

export const shouldAllowExamAccess = (isCourseCompleted: boolean, isAssignmentExpired: boolean = false): boolean => {
  // Block exam access if assignment is expired or course is completed
  return !isCourseCompleted && !isAssignmentExpired;
};

export const getCourseAccessMode = (isCourseCompleted: boolean, isAssignmentExpired: boolean = false): 'interactive' | 'readonly' | 'blocked' => {
  if (isAssignmentExpired) return 'blocked';
  if (isCourseCompleted) return 'readonly';
  return 'interactive';
};

export const getReadOnlyMessage = (type: 'lesson' | 'exam' | 'liveclass', isExpired: boolean = false): string => {
  if (isExpired) {
    return 'El tiempo de acceso a este curso ha expirado. No puedes acceder al contenido.';
  }
  
  switch (type) {
    case 'lesson':
      return 'Este curso está completado. Solo puedes ver el contenido.';
    case 'exam':
      return 'Este curso está completado. No puedes realizar más exámenes.';
    case 'liveclass':
      return 'Este curso está completado. Puedes acceder al enlace pero no registrar progreso.';
    default:
      return 'Este curso está completado y en modo solo lectura.';
  }
};