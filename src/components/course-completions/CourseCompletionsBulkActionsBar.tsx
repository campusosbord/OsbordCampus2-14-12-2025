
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
import { Trash2 } from "lucide-react";

interface CourseCompletionsBulkActionsBarProps {
  selectedCount: number;
  onHideSelected: () => void;
  canDelete: boolean;
}

export const CourseCompletionsBulkActionsBar = ({
  selectedCount,
  onHideSelected,
  canDelete
}: CourseCompletionsBulkActionsBarProps) => {
  // No mostrar la barra si no hay selecciones o si el usuario no puede borrar
  if (selectedCount === 0 || !canDelete) return null;

  return (
    <div className="flex items-center gap-2 pt-2 border-t">
      <span className="text-sm text-muted-foreground">
        {selectedCount} seleccionada{selectedCount !== 1 ? 's' : ''}
      </span>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            size="sm"
            variant="destructive"
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Borrar seleccionadas
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Borrar Registros de Finalización</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres borrar {selectedCount} registro{selectedCount !== 1 ? 's' : ''} de finalización? 
              Esta acción eliminará permanentemente los registros seleccionados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={onHideSelected}
              className="bg-red-600 hover:bg-red-700"
            >
              Borrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
