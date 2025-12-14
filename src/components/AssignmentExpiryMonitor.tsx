import { useAssignmentExpiryMonitor } from "@/hooks/useAssignmentExpiryMonitor";

/**
 * Componente que monitorea automáticamente las asignaciones expiradas
 * Se ejecuta en background para mantener los estados actualizados
 */
export const AssignmentExpiryMonitor = () => {
  // El hook se encarga de todo el monitoreo automático
  useAssignmentExpiryMonitor();
  
  // Este componente no renderiza nada, solo ejecuta el hook
  return null;
};