
import { Button } from "@/components/ui/button";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2, CheckSquare, Square } from "lucide-react";

interface AssignmentBulkActionsBarProps {
  selectedCount: number;
  totalFilteredCount: number;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDeleteSelected: () => void;
  isAllSelected: boolean;
}

export const AssignmentBulkActionsBar = ({
  selectedCount,
  totalFilteredCount,
  onSelectAll,
  onDeselectAll,
  onDeleteSelected,
  isAllSelected
}: AssignmentBulkActionsBarProps) => {
  if (totalFilteredCount === 0) return null;

  return (
    <div className="flex items-center justify-between p-4 bg-muted/50 border rounded-lg">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={isAllSelected ? onDeselectAll : onSelectAll}
          className="flex items-center gap-2"
        >
          {isAllSelected ? (
            <>
              <Square className="h-4 w-4" />
              Deseleccionar Todo
            </>
          ) : (
            <>
              <CheckSquare className="h-4 w-4" />
              Seleccionar Todo ({totalFilteredCount})
            </>
          )}
        </Button>
        
        {selectedCount > 0 && (
          <span className="text-sm text-muted-foreground">
            {selectedCount} de {totalFilteredCount} seleccionada{selectedCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {selectedCount > 0 && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Borrar Seleccionadas ({selectedCount})
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Eliminación Masiva</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Estás seguro de que quieres eliminar {selectedCount} asignación{selectedCount !== 1 ? 'es' : ''}? 
                Esta acción no se puede deshacer y eliminará permanentemente las asignaciones seleccionadas.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDeleteSelected}
                className="bg-red-600 hover:bg-red-700"
              >
                Eliminar {selectedCount} Asignación{selectedCount !== 1 ? 'es' : ''}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};
