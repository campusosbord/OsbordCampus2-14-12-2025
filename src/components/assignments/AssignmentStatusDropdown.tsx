
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MoreHorizontal, CheckCircle, XCircle, RotateCcw, Trash2 } from "lucide-react";
import { Assignment } from "@/contexts/types";

interface AssignmentStatusDropdownProps {
  assignment: Assignment;
  onStatusChange: (assignmentId: string, action: 'complete' | 'cancel' | 'reactivate') => void;
  onRemove: (courseId: string, studentId: string) => void;
}

export const AssignmentStatusDropdown = ({ 
  assignment, 
  onStatusChange, 
  onRemove 
}: AssignmentStatusDropdownProps) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    open: boolean;
    action: 'complete' | 'cancel' | 'reactivate' | 'delete' | null;
    title: string;
    description: string;
  }>({
    open: false,
    action: null,
    title: '',
    description: ''
  });

  const handleAction = (action: 'complete' | 'cancel' | 'reactivate' | 'delete') => {
    const confirmations = {
      complete: {
        title: 'Marcar como Completada',
        description: '¿Estás seguro de que quieres marcar esta asignación como completada? El estudiante habrá terminado el curso exitosamente.'
      },
      cancel: {
        title: 'Cancelar Asignación',
        description: '¿Estás seguro de que quieres cancelar esta asignación? El estudiante perderá acceso al curso y la asignación se ocultará por defecto.'
      },
      reactivate: {
        title: 'Reactivar Asignación',
        description: '¿Estás seguro de que quieres reactivar esta asignación? El estudiante volverá a tener acceso al curso.'
      },
      delete: {
        title: 'Eliminar Asignación',
        description: '¿Estás seguro de que quieres eliminar esta asignación? El estudiante perderá acceso al curso y se borrará todo su progreso. Esta acción no se puede deshacer.'
      }
    };

    setShowConfirmDialog({
      open: true,
      action,
      ...confirmations[action]
    });
  };

  const confirmAction = () => {
    if (showConfirmDialog.action === 'delete') {
      onRemove(assignment.courseId, assignment.studentId);
    } else if (showConfirmDialog.action) {
      onStatusChange(assignment.id, showConfirmDialog.action);
    }
    setShowConfirmDialog({ open: false, action: null, title: '', description: '' });
  };

  const getAvailableActions = () => {
    const actions = [];
    
    switch (assignment.status) {
      case 'active':
        actions.push(
          { action: 'complete', label: 'Marcar como completada', icon: CheckCircle, color: 'text-green-600' },
          { action: 'cancel', label: 'Cancelar asignación', icon: XCircle, color: 'text-red-600' }
        );
        break;
      case 'expired':
        actions.push(
          { action: 'complete', label: 'Marcar como completada', icon: CheckCircle, color: 'text-green-600' },
          { action: 'cancel', label: 'Cancelar asignación', icon: XCircle, color: 'text-red-600' },
          { action: 'reactivate', label: 'Reactivar', icon: RotateCcw, color: 'text-blue-600' }
        );
        break;
      case 'completed':
        actions.push(
          { action: 'reactivate', label: 'Reactivar', icon: RotateCcw, color: 'text-blue-600' }
        );
        break;
      case 'cancelled':
        actions.push(
          { action: 'reactivate', label: 'Reactivar', icon: RotateCcw, color: 'text-blue-600' }
        );
        break;
    }

    return actions;
  };

  const availableActions = getAvailableActions();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {availableActions.map((action) => {
            const Icon = action.icon;
            return (
              <DropdownMenuItem
                key={action.action}
                onClick={() => handleAction(action.action as any)}
                className={`cursor-pointer ${action.color}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                {action.label}
              </DropdownMenuItem>
            );
          })}
          
          {availableActions.length > 0 && <DropdownMenuSeparator />}
          
          <DropdownMenuItem
            onClick={() => handleAction('delete')}
            className="cursor-pointer text-red-600 focus:text-red-600"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar asignación
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showConfirmDialog.open} onOpenChange={(open) => 
        setShowConfirmDialog(prev => ({ ...prev, open }))
      }>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{showConfirmDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {showConfirmDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              className={
                showConfirmDialog.action === 'delete' || showConfirmDialog.action === 'cancel'
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-blue-600 hover:bg-blue-700"
              }
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
