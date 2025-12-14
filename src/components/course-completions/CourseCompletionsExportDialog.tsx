
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Download } from "lucide-react";

interface CourseCompletionsExportDialogProps {
  completionsCount: number;
  hiddenCount: number;
  isExporting: boolean;
  exportIncludeHidden: boolean;
  onExportIncludeHiddenChange: (checked: boolean) => void;
  onExport: () => void;
}

export const CourseCompletionsExportDialog = ({
  completionsCount,
  hiddenCount,
  isExporting,
  exportIncludeHidden,
  onExportIncludeHiddenChange,
  onExport
}: CourseCompletionsExportDialogProps) => {
  if (completionsCount === 0) return null;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={isExporting}
        >
          <Download className="h-4 w-4 mr-2" />
          {isExporting ? 'Exportando...' : 'Exportar CSV'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Exportar Finalizaciones a CSV</AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>¿Quieres exportar las finalizaciones de cursos a un archivo CSV?</p>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="include-hidden"
                checked={exportIncludeHidden}
                onCheckedChange={(checked) => onExportIncludeHiddenChange(checked as boolean)}
              />
              <label htmlFor="include-hidden" className="text-sm">
                Incluir registros ocultos ({hiddenCount} registros)
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Se exportarán {exportIncludeHidden ? completionsCount : completionsCount - hiddenCount} registros.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onExport}>
            Exportar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
