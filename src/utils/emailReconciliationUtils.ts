
import { supabase } from '@/integrations/supabase/client';

export interface ReconciliationResult {
  table: string;
  total_orphaned: number;
  reconnected: number;
  remaining_orphaned: number;
  success: boolean;
}

export interface GlobalReconciliationResult {
  assignments: ReconciliationResult;
  lesson_progress: ReconciliationResult;
  exam_attempts: ReconciliationResult;
  course_completions: ReconciliationResult;
  course_timers: ReconciliationResult;
  notifications: ReconciliationResult;
  total_reconnected: number;
  total_remaining_orphaned: number;
  success: boolean;
}

export interface ImportReconciliationResult {
  sync_phase: any;
  reconciliation_phase: GlobalReconciliationResult;
  validation_phase: any;
  success: boolean;
  message: string;
}

export interface SystemStats {
  assignments: { total: number; with_email: number; without_email: number };
  lesson_progress: { total: number; with_email: number; without_email: number };
  exam_attempts: { total: number; with_email: number; without_email: number };
  course_completions: { total: number; with_email: number; without_email: number };
  course_timers: { total: number; with_email: number; without_email: number };
  notifications: { total: number; with_email: number; without_email: number };
}

export interface CleanupResult {
  assignments_cleaned: number;
  lesson_progress_cleaned: number;
  exam_attempts_cleaned: number;
  course_completions_cleaned: number;
  course_timers_cleaned: number;
  notifications_cleaned: number;
  total_cleaned: number;
  success: boolean;
}

export interface SyncResult {
  assignments_synced: number;
  lesson_progress_synced: number;
  exam_attempts_synced: number;
  course_completions_synced: number;
  course_timers_synced: number;
  notifications_synced: number;
  success: boolean;
  message: string;
}

export interface ValidationResult {
  assignments_inconsistent: number;
  lesson_progress_inconsistent: number;
  exam_attempts_inconsistent: number;
  course_completions_inconsistent: number;
  course_timers_inconsistent: number;
  notifications_inconsistent: number;
  total_inconsistent: number;
  is_consistent: boolean;
}

// Type guard functions
const isGlobalReconciliationResult = (data: any): data is GlobalReconciliationResult => {
  return data && typeof data === 'object' && 
         typeof data.success === 'boolean' &&
         typeof data.total_reconnected === 'number' &&
         typeof data.total_remaining_orphaned === 'number';
};

const isImportReconciliationResult = (data: any): data is ImportReconciliationResult => {
  return data && typeof data === 'object' && 
         typeof data.success === 'boolean' &&
         typeof data.message === 'string';
};

const isSystemStats = (data: any): data is SystemStats => {
  return data && typeof data === 'object' && 
         data.assignments && typeof data.assignments === 'object' &&
         data.lesson_progress && typeof data.lesson_progress === 'object';
};

const isCleanupResult = (data: any): data is CleanupResult => {
  return data && typeof data === 'object' && 
         typeof data.success === 'boolean' &&
         typeof data.total_cleaned === 'number';
};

const isSyncResult = (data: any): data is SyncResult => {
  return data && typeof data === 'object' && 
         typeof data.success === 'boolean' &&
         typeof data.message === 'string';
};

const isValidationResult = (data: any): data is ValidationResult => {
  return data && typeof data === 'object' && 
         typeof data.is_consistent === 'boolean' &&
         typeof data.total_inconsistent === 'number';
};

/**
 * Ejecuta reconciliación por email en todas las tablas
 */
export const executeGlobalEmailReconciliation = async (): Promise<GlobalReconciliationResult> => {
  try {
    console.log('🔄 Starting global email reconciliation...');

    // Ejecutar todas las funciones de reconciliación en paralelo
    const [
      assignmentsResult,
      lessonProgressResult,
      examAttemptsResult,
      courseCompletionsResult,
      courseTimersResult,
      notificationsResult
    ] = await Promise.all([
      supabase.rpc('reconnect_assignments_by_email'),
      supabase.rpc('reconnect_lesson_progress_by_email'),
      supabase.rpc('reconnect_exam_attempts_by_email'),
      supabase.rpc('reconnect_course_completions_by_email'),
      supabase.rpc('reconnect_course_timers_by_email'),
      supabase.rpc('reconnect_notifications_by_email')
    ]);

    // Verificar errores
    const errors = [
      assignmentsResult.error,
      lessonProgressResult.error,
      examAttemptsResult.error,
      courseCompletionsResult.error,
      courseTimersResult.error,
      notificationsResult.error
    ].filter(Boolean);

    if (errors.length > 0) {
      console.error('❌ Some reconciliation functions failed:', errors);
      throw new Error(`Reconciliation errors: ${errors.map(e => e?.message).join(', ')}`);
    }

    // Calcular totales
    const results = [
      assignmentsResult.data,
      lessonProgressResult.data,
      examAttemptsResult.data,
      courseCompletionsResult.data,
      courseTimersResult.data,
      notificationsResult.data
    ];

    const totalReconnected = results.reduce((sum, result) => sum + ((result as any)?.reconnected || 0), 0);
    const totalRemainingOrphaned = results.reduce((sum, result) => sum + ((result as any)?.remaining_orphaned || 0), 0);

    const globalResult: GlobalReconciliationResult = {
      assignments: assignmentsResult.data as unknown as ReconciliationResult,
      lesson_progress: lessonProgressResult.data as unknown as ReconciliationResult,
      exam_attempts: examAttemptsResult.data as unknown as ReconciliationResult,
      course_completions: courseCompletionsResult.data as unknown as ReconciliationResult,
      course_timers: courseTimersResult.data as unknown as ReconciliationResult,
      notifications: notificationsResult.data as unknown as ReconciliationResult,
      total_reconnected: totalReconnected,
      total_remaining_orphaned: totalRemainingOrphaned,
      success: true
    };

    console.log('✅ Global email reconciliation completed:', globalResult);
    return globalResult;

  } catch (error) {
    console.error('❌ Global email reconciliation failed:', error);
    throw error;
  }
};

/**
 * Ejecuta el proceso completo de reconciliación para importación
 */
export const executeImportReconciliation = async (): Promise<ImportReconciliationResult> => {
  try {
    console.log('🚀 Starting complete import reconciliation process...');

    const { data, error } = await supabase.rpc('execute_import_reconciliation');

    if (error) {
      console.error('❌ Error executing import reconciliation:', error);
      throw error;
    }

    if (!isImportReconciliationResult(data)) {
      throw new Error('Invalid response format from execute_import_reconciliation');
    }

    console.log('✅ Import reconciliation completed successfully:', data);
    return data;

  } catch (error) {
    console.error('❌ Import reconciliation process failed:', error);
    throw error;
  }
};

/**
 * Sincroniza todos los emails existentes en el sistema
 */
export const syncAllExistingEmails = async (): Promise<SyncResult> => {
  try {
    console.log('📧 Syncing all existing emails...');

    const { data, error } = await supabase.rpc('sync_all_existing_emails');

    if (error) {
      console.error('❌ Error syncing existing emails:', error);
      throw error;
    }

    if (!isSyncResult(data)) {
      throw new Error('Invalid response format from sync_all_existing_emails');
    }

    console.log('✅ All existing emails synced successfully:', data);
    return data;

  } catch (error) {
    console.error('❌ Error syncing existing emails:', error);
    throw error;
  }
};

/**
 * Limpia registros huérfanos del sistema
 */
export const cleanupOrphanedRecords = async (): Promise<CleanupResult> => {
  try {
    console.log('🧹 Cleaning up orphaned records...');

    const { data, error } = await supabase.rpc('cleanup_orphaned_records');

    if (error) {
      console.error('❌ Error cleaning up orphaned records:', error);
      throw error;
    }

    if (!isCleanupResult(data)) {
      throw new Error('Invalid response format from cleanup_orphaned_records');
    }

    console.log('✅ Orphaned records cleaned up successfully:', data);
    return data;

  } catch (error) {
    console.error('❌ Error cleaning up orphaned records:', error);
    throw error;
  }
};

/**
 * Obtiene estadísticas completas del sistema de reconciliación
 */
export const getSystemReconciliationStats = async (): Promise<SystemStats> => {
  try {
    console.log('📊 Getting system reconciliation statistics...');

    const { data, error } = await supabase.rpc('get_system_reconciliation_stats');

    if (error) {
      console.error('❌ Error getting system statistics:', error);
      throw error;
    }

    if (!isSystemStats(data)) {
      throw new Error('Invalid response format from get_system_reconciliation_stats');
    }

    console.log('✅ System statistics retrieved successfully:', data);
    return data;

  } catch (error) {
    console.error('❌ Error getting system statistics:', error);
    throw error;
  }
};

/**
 * Valida la consistencia de emails en todas las tablas
 */
export const validateEmailConsistency = async (): Promise<ValidationResult> => {
  try {
    console.log('🔍 Validating email consistency across all tables...');

    const { data, error } = await supabase.rpc('validate_all_email_consistency');

    if (error) {
      console.error('❌ Error validating email consistency:', error);
      throw error;
    }

    if (!isValidationResult(data)) {
      throw new Error('Invalid response format from validate_all_email_consistency');
    }

    console.log('✅ Email consistency validation completed:', data);
    return data;

  } catch (error) {
    console.error('❌ Email consistency validation failed:', error);
    throw error;
  }
};

/**
 * Busca un usuario por email
 */
export const findUserByEmail = async (email: string): Promise<string | null> => {
  try {
    console.log('🔍 Finding user by email:', email);

    const { data, error } = await supabase.rpc('find_user_by_email', { email_param: email });

    if (error) {
      console.error('❌ Error finding user by email:', error);
      throw error;
    }

    const userId = data as string | null;
    console.log('✅ User found by email:', { email, userId });
    return userId;

  } catch (error) {
    console.error('❌ Finding user by email failed:', error);
    throw error;
  }
};

/**
 * Obtiene estadísticas de datos huérfanos por tabla
 */
export const getOrphanedDataStatistics = async () => {
  try {
    console.log('📊 Getting orphaned data statistics...');

    // Estas consultas podrían ser implementadas como funciones de base de datos más adelante
    const queries = [
      // Assignments huérfanos
      supabase.from('course_assignments').select('id', { count: 'exact', head: true }).is('student_email', null),
      
      // Lesson progress huérfano
      supabase.from('lesson_progress').select('id', { count: 'exact', head: true }).is('student_email', null),
      
      // Exam attempts huérfanos
      supabase.from('exam_attempts').select('id', { count: 'exact', head: true }).is('student_email', null),
      
      // Course completions huérfanas
      supabase.from('course_completions').select('id', { count: 'exact', head: true }).is('student_email', null),
      
      // Course timers huérfanos
      supabase.from('course_timers').select('id', { count: 'exact', head: true }).is('student_email', null),
      
      // Notifications huérfanas
      supabase.from('notifications').select('id', { count: 'exact', head: true }).is('recipient_email', null)
    ];

    const results = await Promise.all(queries);

    const statistics = {
      assignments_without_email: results[0].count || 0,
      lesson_progress_without_email: results[1].count || 0,
      exam_attempts_without_email: results[2].count || 0,
      course_completions_without_email: results[3].count || 0,
      course_timers_without_email: results[4].count || 0,
      notifications_without_email: results[5].count || 0,
      total_without_email: (results[0].count || 0) + (results[1].count || 0) + (results[2].count || 0) + (results[3].count || 0) + (results[4].count || 0) + (results[5].count || 0)
    };

    console.log('✅ Orphaned data statistics:', statistics);
    return statistics;

  } catch (error) {
    console.error('❌ Error getting orphaned data statistics:', error);
    throw error;
  }
};
