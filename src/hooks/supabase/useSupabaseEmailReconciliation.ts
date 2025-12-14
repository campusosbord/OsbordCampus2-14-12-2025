
import { useState } from 'react';
import { toast } from 'sonner';
import {
  executeGlobalEmailReconciliation,
  executeImportReconciliation,
  syncAllExistingEmails,
  cleanupOrphanedRecords,
  getSystemReconciliationStats,
  validateEmailConsistency,
  findUserByEmail,
  getOrphanedDataStatistics,
  type GlobalReconciliationResult,
  type ImportReconciliationResult,
  type SystemStats,
  type CleanupResult,
  type SyncResult,
  type ValidationResult
} from '@/utils/emailReconciliationUtils';

export const useSupabaseEmailReconciliation = () => {
  const [loading, setLoading] = useState(false);

  /**
   * Ejecuta reconciliación global por email
   */
  const executeGlobalReconciliation = async (): Promise<GlobalReconciliationResult | null> => {
    try {
      setLoading(true);
      console.log('🔄 Starting global email reconciliation...');
      
      const result = await executeGlobalEmailReconciliation();
      
      if (result.success) {
        toast.success(`Reconciliación completada: ${result.total_reconnected} registros reconectados`);
      } else {
        toast.warning(`Reconciliación parcial: ${result.total_remaining_orphaned} registros sin reconectar`);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error in global reconciliation:', error);
      toast.error('Error en reconciliación global por email');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Ejecuta el proceso completo de reconciliación para importación
   */
  const executeFullImportReconciliation = async (): Promise<ImportReconciliationResult | null> => {
    try {
      setLoading(true);
      console.log('🚀 Starting full import reconciliation...');
      
      const result = await executeImportReconciliation();
      
      if (result.success) {
        toast.success('Proceso completo de reconciliación de importación completado exitosamente');
      } else {
        toast.error('Falló el proceso de reconciliación de importación');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error in import reconciliation:', error);
      toast.error('Error en proceso de reconciliación de importación');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Sincroniza todos los emails existentes
   */
  const syncExistingEmails = async (): Promise<SyncResult | null> => {
    try {
      setLoading(true);
      console.log('📧 Syncing all existing emails...');
      
      const result = await syncAllExistingEmails();
      
      if (result.success) {
        toast.success('Todos los emails existentes han sido sincronizados');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error syncing emails:', error);
      toast.error('Error al sincronizar emails existentes');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Limpia registros huérfanos
   */
  const cleanupOrphaned = async (): Promise<CleanupResult | null> => {
    try {
      setLoading(true);
      console.log('🧹 Cleaning up orphaned records...');
      
      const result = await cleanupOrphanedRecords();
      
      if (result.success && result.total_cleaned > 0) {
        toast.success(`Limpieza completada: ${result.total_cleaned} registros huérfanos eliminados`);
      } else if (result.total_cleaned === 0) {
        toast.info('No se encontraron registros huérfanos para limpiar');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error cleaning up records:', error);
      toast.error('Error al limpiar registros huérfanos');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Obtiene estadísticas del sistema
   */
  const getSystemStats = async (): Promise<SystemStats | null> => {
    try {
      setLoading(true);
      console.log('📊 Getting system statistics...');
      
      const result = await getSystemReconciliationStats();
      
      return result;
    } catch (error) {
      console.error('❌ Error getting system stats:', error);
      toast.error('Error al obtener estadísticas del sistema');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Valida consistencia de emails
   */
  const validateConsistency = async (): Promise<ValidationResult | null> => {
    try {
      setLoading(true);
      console.log('🔍 Validating email consistency...');
      
      const result = await validateEmailConsistency();
      
      if (result.is_consistent) {
        toast.success('Todos los emails están sincronizados correctamente');
      } else {
        toast.warning(`Inconsistencias encontradas: ${result.total_inconsistent} registros`);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error validating consistency:', error);
      toast.error('Error al validar consistencia de emails');
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Busca usuario por email
   */
  const findUser = async (email: string): Promise<string | null> => {
    try {
      console.log('🔍 Finding user by email:', email);
      
      const userId = await findUserByEmail(email);
      
      if (userId) {
        console.log('✅ User found:', userId);
      } else {
        console.log('⚠️ User not found for email:', email);
      }
      
      return userId;
    } catch (error) {
      console.error('❌ Error finding user:', error);
      return null;
    }
  };

  /**
   * Obtiene estadísticas de datos huérfanos
   */
  const getOrphanedStats = async () => {
    try {
      setLoading(true);
      console.log('📊 Getting orphaned data statistics...');
      
      const result = await getOrphanedDataStatistics();
      
      return result;
    } catch (error) {
      console.error('❌ Error getting orphaned stats:', error);
      toast.error('Error al obtener estadísticas de datos huérfanos');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    executeGlobalReconciliation,
    executeFullImportReconciliation,
    syncExistingEmails,
    cleanupOrphaned,
    getSystemStats,
    validateConsistency,
    findUser,
    getOrphanedStats
  };
};
