
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, AlertTriangle, CheckCircle, X, Filter } from "lucide-react";

interface UserAdvancedFiltersProps {
  assignmentStatusFilter: string;
  setAssignmentStatusFilter: (status: string) => void;
  activeFiltersCount: number;
  onClearAllFilters: () => void;
}

export const UserAdvancedFilters = ({
  assignmentStatusFilter,
  setAssignmentStatusFilter,
  activeFiltersCount,
  onClearAllFilters
}: UserAdvancedFiltersProps) => {
  const getFilterIcon = (status: string) => {
    switch (status) {
      case 'expired':
        return <AlertTriangle className="h-4 w-4" />;
      case 'expiring-soon':
        return <Clock className="h-4 w-4" />;
      case 'active':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Select filter - mantener en la parte superior */}
      <div className="flex-shrink-0">
        <Select value={assignmentStatusFilter} onValueChange={setAssignmentStatusFilter}>
          <SelectTrigger className="w-full h-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white shadow-sm">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <SelectValue placeholder="Estado de asignaciones" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las asignaciones</SelectItem>
            <SelectItem value="expired">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                Asignaciones vencidas
              </div>
            </SelectItem>
            <SelectItem value="expiring-soon">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" />
                Vencen pronto (24h)
              </div>
            </SelectItem>
            <SelectItem value="active">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Asignaciones activas
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Active filters display - posicionado de forma absoluta para no afectar el layout */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center justify-start gap-3">
          <Badge variant="secondary" className="flex items-center gap-2 bg-blue-50 text-blue-700 border-blue-200 px-3 py-1.5 rounded-full">
            {getFilterIcon(assignmentStatusFilter)}
            <span className="text-sm font-medium">
              {activeFiltersCount} filtro{activeFiltersCount !== 1 ? 's' : ''} activo{activeFiltersCount !== 1 ? 's' : ''}
            </span>
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAllFilters}
            className="h-8 px-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors duration-200 text-sm"
          >
            <X className="h-4 w-4 mr-1" />
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
};
