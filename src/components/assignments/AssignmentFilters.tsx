
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface AssignmentFiltersProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  includeCancelled: boolean;
  setIncludeCancelled: (include: boolean) => void;
  statusCounts?: {
    all: number;
    active: number;
    completed: number;
    expired: number;
    cancelled: number;
  };
}

export const AssignmentFilters = ({
  searchTerm,
  setSearchTerm,
  filterStatus,
  setFilterStatus,
  includeCancelled,
  setIncludeCancelled,
  statusCounts
}: AssignmentFiltersProps) => {
  const activeFiltersCount = [
    filterStatus !== 'all',
    searchTerm.length > 0,
    includeCancelled
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setIncludeCancelled(false);
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-4">
          {/* Search and Status Filter Row */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por estudiante o curso..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 p-0 hover:bg-muted"
                  onClick={() => setSearchTerm('')}
                >
                  <X className="h-3 w-3" />
                  <span className="sr-only">Limpiar búsqueda</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    Todos los estados {statusCounts && `(${statusCounts.all})`}
                  </SelectItem>
                  <SelectItem value="active">
                    Activas {statusCounts && `(${statusCounts.active})`}
                  </SelectItem>
                  <SelectItem value="completed">
                    Completadas {statusCounts && `(${statusCounts.completed})`}
                  </SelectItem>
                  <SelectItem value="expired">
                    Expiradas {statusCounts && `(${statusCounts.expired})`}
                  </SelectItem>
                  <SelectItem value="cancelled">
                    Canceladas {statusCounts && `(${statusCounts.cancelled})`}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Include Cancelled Checkbox */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="includeCancelled"
              checked={includeCancelled}
              onCheckedChange={setIncludeCancelled}
            />
            <label
              htmlFor="includeCancelled"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Incluir asignaciones canceladas
              {statusCounts && statusCounts.cancelled > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {statusCounts.cancelled}
                </Badge>
              )}
            </label>
          </div>

          {/* Active Filters */}
          {activeFiltersCount > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Filtros activos:</span>
              
              {filterStatus !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Estado: {filterStatus}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => setFilterStatus('all')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              
              {searchTerm && (
                <Badge variant="secondary" className="gap-1">
                  Búsqueda: "{searchTerm}"
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => setSearchTerm('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              
              {includeCancelled && (
                <Badge variant="secondary" className="gap-1">
                  Incluir canceladas
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => setIncludeCancelled(false)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="h-6 text-xs"
              >
                Limpiar todos
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
