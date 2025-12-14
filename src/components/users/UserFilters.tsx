
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User as UserType, UserRole } from "@/contexts/LMSContext";
import { UserSearchBar } from "./UserSearchBar";
import { UserAdvancedFilters } from "./UserAdvancedFilters";

interface UserFiltersProps {
  filteredUsers: UserType[];
  filterRole: string;
  setFilterRole: (role: string) => void;
  setIsCreateDialogOpen: (open: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  assignmentStatusFilter: string;
  setAssignmentStatusFilter: (status: string) => void;
  activeFiltersCount: number;
  onClearAllFilters: () => void;
}

export const UserFilters = ({ 
  filteredUsers, 
  filterRole, 
  setFilterRole, 
  setIsCreateDialogOpen,
  searchTerm,
  setSearchTerm,
  assignmentStatusFilter,
  setAssignmentStatusFilter,
  activeFiltersCount,
  onClearAllFilters
}: UserFiltersProps) => {
  const getRoleText = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'instructor': return 'Instructor';
      case 'student': return 'Estudiante';
      default: return role;
    }
  };

  return (
    <div className="w-full">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="space-y-8">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Lista de Usuarios</h2>
              <p className="text-base text-gray-600">
                {filteredUsers.length} usuario{filteredUsers.length !== 1 ? 's' : ''} 
                {filterRole !== 'all' && ` (${getRoleText(filterRole)}s)`}
              </p>
            </div>
            
            <Button 
              onClick={() => setIsCreateDialogOpen(true)} 
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              + Crear Usuario
            </Button>
          </div>

          {/* Modern Search and Filters Section */}
          <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border-2 border-gray-100 shadow-xl p-8">
            <div className="space-y-6">
              {/* Search Bar - Centered and Full Width */}
              <div className="w-full max-w-2xl mx-auto">
                <UserSearchBar
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  placeholder="Buscar por nombre o email..."
                />
              </div>
              
              {/* Filters Row - Con altura fija para ambos elementos */}
              <div className="flex flex-col lg:flex-row gap-6 items-start justify-center max-w-3xl mx-auto">
                <div className="w-full lg:w-auto lg:min-w-[200px] lg:flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Filtrar por rol
                  </label>
                  {/* Contenedor con altura fija para el primer select */}
                  <div className="h-12">
                    <Select value={filterRole} onValueChange={setFilterRole}>
                      <SelectTrigger className="w-full h-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white shadow-sm">
                        <SelectValue placeholder="Filtrar por rol" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos los roles</SelectItem>
                        <SelectItem value="admin">Administradores</SelectItem>
                        <SelectItem value="instructor">Instructores</SelectItem>
                        <SelectItem value="student">Estudiantes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="w-full lg:w-auto lg:min-w-[250px] lg:flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Estado de asignaciones
                  </label>
                  {/* Contenedor con la misma altura para el segundo componente */}
                  <div className="min-h-12">
                    <UserAdvancedFilters
                      assignmentStatusFilter={assignmentStatusFilter}
                      setAssignmentStatusFilter={setAssignmentStatusFilter}
                      activeFiltersCount={activeFiltersCount}
                      onClearAllFilters={onClearAllFilters}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
