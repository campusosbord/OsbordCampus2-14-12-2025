
/**
 * Utility functions for determining course access permissions
 * This centralizes the complex logic around course completion, expiration, and access.
 */

export interface CourseAccessState {
  isExpired: boolean;
  isCompleted: boolean;
  hasActiveAssignment: boolean;
  completionGrade?: number;
  passingGrade?: number;
  isAdmin?: boolean;
  isInstructor?: boolean; // Instructor privilege flag
}

/**
 * CRITICAL: Determines if a user should be blocked from accessing course content
 * PRIORITY 0: Admins ALWAYS have access (no exceptions)
 * PRIORITY 1: Course instructors ALWAYS have access to their own courses (no exceptions)
 * PRIORITY 2: Expired assignments ALWAYS block access for non-admins/non-instructors (no exceptions)
 * PRIORITY 3: Completed courses with active assignments allow read-only access
 * PRIORITY 4: Active assignments allow full access
 * PRIORITY 5: Completed courses without assignments allow access
 */
export const shouldBlockCourseAccess = (state: CourseAccessState): boolean => {
  // PRIORITY 0: Admins ALWAYS have full access
  if (state.isAdmin) {
    console.log('✅ Admin user - FULL ACCESS GRANTED (bypassing all restrictions)');
    return false;
  }
  
  // PRIORITY 1: Course instructors ALWAYS have access to their own courses
  if (state.isInstructor) {
    console.log('✅ Course instructor - FULL ACCESS GRANTED (course owner)');
    return false;
  }
  
  // PRIORITY 2: If assignment is expired, ALWAYS block access (for regular students)
  if (state.isExpired) {
    console.log('❌ Assignment expired - access BLOCKED (student with expired assignment)');
    return true;
  }
  
  // PRIORITY 3: If course is completed and assignment not expired, allow access (read-only)
  if (state.isCompleted && !state.isExpired) {
    console.log('✅ Course completed and not expired - access granted (read-only)');
    return false;
  }
  
  // PRIORITY 4: If has active assignment and not expired, allow access
  if (state.hasActiveAssignment && !state.isExpired) {
    console.log('✅ Active assignment - access granted');
    return false;
  }
  
  // Default: block access for safety
  console.log('❌ Default case - access blocked for safety');
  return true;
};

/**
 * Gets the appropriate course status for display
 * Priority: admin_access > instructor_access > expired > completed > in_progress > not_started
 */
export const getCourseDisplayStatus = (state: CourseAccessState): {
  status: 'completed' | 'expired' | 'in_progress' | 'not_started' | 'admin_access' | 'instructor_access';
  isApproved?: boolean;
  message: string;
} => {
  // PRIORITY 0: Admin access has highest priority
  if (state.isAdmin) {
    return {
      status: 'admin_access' as any,
      message: 'Acceso Administrativo'
    };
  }
  
  // PRIORITY 1: Instructor access for course owners
  if (state.isInstructor) {
    return {
      status: 'instructor_access' as any,
      message: 'Acceso de Instructor (Propietario)'
    };
  }
  
  // PRIORITY 2: Expiration has highest priority for regular students
  if (state.isExpired) {
    return {
      status: 'expired',
      message: 'Tiempo de Acceso Expirado'
    };
  }
  
  // PRIORITY 3: Completed status only if not expired
  if (state.isCompleted) {
    const isApproved = state.completionGrade && state.passingGrade 
      ? state.completionGrade >= state.passingGrade 
      : true;
    
    return {
      status: 'completed',
      isApproved,
      message: isApproved ? '¡Curso Aprobado!' : 'Curso Reprobado'
    };
  }
  
  // PRIORITY 4: Check if in progress
  if (state.hasActiveAssignment) {
    return {
      status: 'in_progress',
      message: 'Curso en Progreso'
    };
  }
  
  // Default to not started
  return {
    status: 'not_started',
    message: 'Curso no Iniciado'
  };
};

/**
 * Determines if the course should show read-only mode
 * Completed courses should be accessible but read-only (only if not expired)
 * Admins and instructors never have read-only restrictions
 */
export const shouldShowReadOnlyMode = (state: CourseAccessState): boolean => {
  // Admins and instructors never have read-only restrictions
  if (state.isAdmin || state.isInstructor) {
    return false;
  }
  
  // Show read-only mode if completed and assignment hasn't expired yet
  return state.isCompleted && !state.isExpired;
};

/**
 * Determines if course content should be accessible
 * This is the main function to check before showing course content
 * Admins and course instructors ALWAYS have access
 */
export const isCourseAccessible = (state: CourseAccessState): boolean => {
  // Admins and instructors always have access
  if (state.isAdmin || state.isInstructor) {
    return true;
  }
  
  return !shouldBlockCourseAccess(state);
};
