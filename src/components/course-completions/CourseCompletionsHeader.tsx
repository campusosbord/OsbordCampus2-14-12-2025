
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Trophy, Eye } from "lucide-react";
import { CourseCompletionsExportDialog } from "./CourseCompletionsExportDialog";

interface CourseCompletionsHeaderProps {
  visibleCount: number;
  hiddenCount: number;
  showHidden: boolean;
  allSelected: boolean;
  someSelected: boolean;
  selectedCount: number;
  completionsCount: number;
  isExporting: boolean;
  exportIncludeHidden: boolean;
  canDelete: boolean;
  onToggleShowHidden: () => void;
  onSelectAll: (checked: boolean) => void;
  onExportIncludeHiddenChange: (checked: boolean) => void;
  onExport: () => void;
}

export const CourseCompletionsHeader = ({
  visibleCount,
  hiddenCount,
  showHidden,
  allSelected,
  someSelected,
  selectedCount,
  completionsCount,
  isExporting,
  exportIncludeHidden,
  canDelete,
  onToggleShowHidden,
  onSelectAll,
  onExportIncludeHiddenChange,
  onExport
}: CourseCompletionsHeaderProps) => {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Trophy className="h-5 w-5" />
        Cursos Finalizados
        <Badge variant="secondary">{visibleCount}</Badge>
        {hiddenCount > 0 && (
          <Badge variant="outline">{hiddenCount} ocultos</Badge>
        )}
      </div>
      <div className="flex items-center gap-4">
        <CourseCompletionsExportDialog
          completionsCount={completionsCount}
          hiddenCount={hiddenCount}
          isExporting={isExporting}
          exportIncludeHidden={exportIncludeHidden}
          onExportIncludeHiddenChange={onExportIncludeHiddenChange}
          onExport={onExport}
        />
        {canDelete && hiddenCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleShowHidden}
          >
            <Eye className="h-4 w-4 mr-2" />
            {showHidden ? 'Ocultar registros ocultos' : 'Mostrar ocultos'}
          </Button>
        )}
        {canDelete && visibleCount > 0 && (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={onSelectAll}
            />
            <span className="text-sm text-muted-foreground">
              Seleccionar todo
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
