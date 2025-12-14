
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, AlertCircle, Loader2, RefreshCw, Shield, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UserStatsCards } from "@/components/users/UserStatsCards";
import { UserFilters } from "@/components/users/UserFilters";
import { UserTableRow } from "@/components/users/UserTableRow";
import { UserDialogs } from "@/components/users/UserDialogs";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { useSupabaseUsersEnhanced } from "@/hooks/supabase/useSupabaseUsersEnhanced";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { useState, useMemo, useEffect, useCallback } from "react";
import type { UserRole, User } from "@/contexts/types";

const UserManagementPage = () => {
  // Get auth context first to check loading state
  const { isAuthenticated: authIsAuthenticated, loading: authLoading } = useAuth();

  const {
    courses,
    assignments,
    profile: currentUser,
    createAssignment,
    deleteAssignment,
    isAuthenticated,
    user: authUser,
    createUser: contextCreateUser,
    loading: supabaseLoading
  } = useSupabaseLMS();

  // Use the enhanced hook for user management with real-time updates
  const {
    users: supabaseUsers,
    loading: usersLoading,
    updating,
    createUser: supabaseCreateUser,
    updateUser,
    deleteUser,
    refetch: refetchUsers
  } = useSupabaseUsersEnhanced(true);

  // Filter states
  const [filterRole, setFilterRole] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState<string>('all');

  // Dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAssignCourseDialogOpen, setIsAssignCourseDialogOpen] = useState(false);
  const [isUnassignCourseDialogOpen, setIsUnassignCourseDialogOpen] = useState(false);

  // Form states
  const [newUser, setNewUser] = useState({ 
    name: '', 
    email: '', 
    role: 'student' as UserRole,
    enrolledCourses: [] as string[]
  });
  const [editingUser, setEditingUser] = useState<any>(null);
  const [assigningUser, setAssigningUser] = useState<any>(null);
  const [unassigningUser, setUnassigningUser] = useState<any>(null);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [courseDuration, setCourseDuration] = useState('');
  const [courseDurationUnit, setCourseDurationUnit] = useState('days');
  const [selectedUnassignCourse, setSelectedUnassignCourse] = useState('');

  // Enhanced permission checking - wait for profile to load
  const isAdmin = currentUser?.role === 'admin';
  const canManageUsers = isAdmin;
  
  // Check if we're still loading any critical data
  const isLoadingCriticalData = authLoading || supabaseLoading || (authIsAuthenticated && !currentUser);

  // Map SupabaseUser to User format - memoized for performance
  const users: User[] = useMemo(() => {
    return supabaseUsers.map(supabaseUser => ({
      id: supabaseUser.id,
      name: supabaseUser.name,
      email: supabaseUser.email,
      role: supabaseUser.role,
      enrolledCourses: [], // Will be calculated from assignments
      createdAt: new Date(supabaseUser.created_at)
    }));
  }, [supabaseUsers]);

  // Available courses (published courses) - memoized
  const availableSupabaseCourses = useMemo(() => {
    return courses
      .filter(course => course.published)
      .map(course => ({
        id: course.id,
        title: course.title,
        description: course.description,
        instructor_id: course.instructor_id || course.instructorName || '',
        published: course.published,
        created_at: course.createdAt?.toISOString() || new Date().toISOString(),
        updated_at: course.createdAt?.toISOString() || new Date().toISOString()
      }));
  }, [courses]);

  // Filtered users - memoized and optimized
  const filteredUsers = useMemo(() => {
    if (!users.length) return [];

    let filtered = users;

    if (filterRole !== 'all') {
      filtered = filtered.filter(user => user.role === filterRole);
    }

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower)
      );
    }

    if (assignmentStatusFilter !== 'all') {
      filtered = filtered.filter(user => {
        const userAssignments = assignments.filter(a => a.student_id === user.id);
        if (assignmentStatusFilter === 'assigned') {
          return userAssignments.length > 0;
        } else if (assignmentStatusFilter === 'unassigned') {
          return userAssignments.length === 0;
        }
        return true;
      });
    }

    return filtered;
  }, [users, filterRole, searchTerm, assignmentStatusFilter, assignments]);

  // Active filters count - memoized
  const activeFiltersCount = useMemo(() => {
    return [
      filterRole !== 'all',
      searchTerm.length > 0,
      assignmentStatusFilter !== 'all'
    ].filter(Boolean).length;
  }, [filterRole, searchTerm, assignmentStatusFilter]);

  const clearAllFilters = useCallback(() => {
    setFilterRole('all');
    setSearchTerm('');
    setAssignmentStatusFilter('all');
  }, []);

  // Enhanced user creation handler with improved validation and error handling
  const handleCreateUser = useCallback(async () => {
    // Basic validation
    if (!newUser.name?.trim()) {
      toast({
        title: "Error",
        description: "El nombre es requerido",
        variant: "destructive"
      });
      return;
    }

    if (!newUser.email?.trim()) {
      toast({
        title: "Error",
        description: "El email es requerido",
        variant: "destructive"
      });
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newUser.email)) {
      toast({
        title: "Error",
        description: "Formato de email inválido",
        variant: "destructive"
      });
      return;
    }

    try {
      // Show loading state
      const loadingToast = toast({
        title: "Creando usuario...",
        description: "Por favor espera mientras se crea el usuario",
      });

      // Call the enhanced createUser function from the hook
      const result = await supabaseCreateUser({
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        role: newUser.role,
        password: (newUser as any).password || undefined
      });

      // Dismiss loading toast
      loadingToast.dismiss();

      if (result?.error) {
        return;
      }

      toast({
        title: "Éxito",
        description: `Usuario ${newUser.name} creado exitosamente`
      });
      
      // Reset form on success
      setNewUser({
        name: '',
        email: '',
        role: 'student',
        enrolledCourses: []
      });
      setIsCreateDialogOpen(false);
      
    } catch (error) {
      console.error('handleCreateUser exception:', error);
      toast({
        title: "Error",
        description: "Error inesperado al crear usuario",
        variant: "destructive"
      });
    }
  }, [newUser, supabaseCreateUser, toast]);

  const handleEditUser = useCallback(async (updates: any) => {
    if (!editingUser) {
      console.error('No user being edited');
      return;
    }
    
    try {
      const result = await updateUser(editingUser.id, updates);
      
      if (result?.error) {
        console.error('User update failed:', result.error);
        return;
      }
      
      setIsEditDialogOpen(false);
      setEditingUser(null);
      
    } catch (error) {
      console.error('handleEditUser exception:', error);
    }
  }, [editingUser, updateUser]);

  const handleDeleteUser = useCallback(async (userId: string) => {
    if (userId === currentUser?.id) {
      return;
    }
    await deleteUser(userId);
  }, [currentUser?.id, deleteUser]);

  // Enhanced course assignment with better error handling and debugging
  const handleAssignCourse = useCallback(async () => {
    if (assigningUser && selectedCourse) {
      // Check if course is already assigned
      const existingAssignment = assignments.find(a => 
        a.student_id === assigningUser.id && a.course_id === selectedCourse
      );
      
      if (existingAssignment) {
        toast({
          title: "Advertencia",
          description: "Este curso ya está asignado al usuario",
          variant: "destructive"
        });
        return;
      }
      
      const assignmentData: any = {
        course_id: selectedCourse,
        student_id: assigningUser.id
      };

      // ENHANCED: Better duration calculation with detailed logging
      if (courseDuration && courseDurationUnit) {
        const durationAmount = parseInt(courseDuration);
        assignmentData.duration_amount = durationAmount;
        assignmentData.duration_unit = courseDurationUnit;
        
        const now = new Date();
        let expiryDate = new Date(now);
        
        switch (courseDurationUnit) {
          case 'minutes':
            expiryDate.setTime(now.getTime() + (durationAmount * 60 * 1000));
            break;
          case 'days':
            expiryDate.setDate(now.getDate() + durationAmount);
            break;
          case 'weeks':
            expiryDate.setDate(now.getDate() + (durationAmount * 7));
            break;
          case 'months':
            expiryDate.setMonth(now.getMonth() + durationAmount);
            break;
          default:
            expiryDate.setDate(now.getDate() + durationAmount);
        }
        
        assignmentData.expires_at = expiryDate.toISOString();
      }

      const result = await createAssignment(assignmentData);
      
      if (result && !result.error) {
        toast({
          title: "Éxito",
          description: `Curso asignado exitosamente a ${assigningUser.name}${
            assignmentData.expires_at ? ` por ${courseDuration} ${courseDurationUnit}` : ' (acceso permanente)'
          }`
        });
        setIsAssignCourseDialogOpen(false);
        setAssigningUser(null);
        setSelectedCourse('');
        setCourseDuration('');
      } else {
        toast({
          title: "Error",
          description: "Error al asignar el curso: " + (result?.error || 'Error desconocido'),
          variant: "destructive"
        });
      }
    }
  }, [assigningUser, selectedCourse, courseDuration, courseDurationUnit, assignments, createAssignment, toast]);

  const handleUnassignCourse = useCallback(async () => {
    if (unassigningUser && selectedUnassignCourse) {
      const assignment = assignments.find(a => 
        a.student_id === unassigningUser.id && a.course_id === selectedUnassignCourse
      );
      if (assignment) {
        await deleteAssignment(assignment.id);
      }
      setIsUnassignCourseDialogOpen(false);
      setUnassigningUser(null);
      setSelectedUnassignCourse('');
    }
  }, [unassigningUser, selectedUnassignCourse, assignments, deleteAssignment]);

  const openEditDialog = useCallback((user: User) => {
    // Convert User to SupabaseUser format
    const supabaseUser = supabaseUsers.find(su => su.id === user.id);
    if (supabaseUser) {
      setEditingUser(supabaseUser);
      setIsEditDialogOpen(true);
    }
  }, [supabaseUsers]);

  const openAssignCourseDialog = useCallback((user: User) => {
    // Convert User to SupabaseUser format
    const supabaseUser = supabaseUsers.find(su => su.id === user.id);
    if (supabaseUser) {
      setAssigningUser(supabaseUser);
      setIsAssignCourseDialogOpen(true);
    }
  }, [supabaseUsers]);

  const openUnassignCourseDialog = useCallback((user: User) => {
    // Convert User to SupabaseUser format
    const supabaseUser = supabaseUsers.find(su => su.id === user.id);
    if (supabaseUser) {
      setUnassigningUser(supabaseUser);
      setIsUnassignCourseDialogOpen(true);
    }
  }, [supabaseUsers]);

  const getUserEnrolledCourses = useCallback((user: any) => {
    return assignments
      .filter(a => a.student_id === user.id)
      .map(a => {
        const course = courses.find(c => c.id === a.course_id);
        if (course) {
          return {
            id: course.id,
            title: course.title,
            description: course.description,
            instructor_id: course.instructor_id || course.instructorName || '',
            published: course.published,
            created_at: course.createdAt?.toISOString() || new Date().toISOString(),
            updated_at: course.createdAt?.toISOString() || new Date().toISOString()
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [assignments, courses]);

  // Show loading state while critical data is loading
  if (isLoadingCriticalData) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Cargando perfil de usuario...</h3>
            <p className="text-gray-600">Verificando autenticación y permisos...</p>
            {authUser && (
              <p className="text-sm text-gray-500 mt-2">
                Usuario autenticado: {authUser.email}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Enhanced loading state with detailed information
  if (usersLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Cargando usuarios...</h3>
            <p className="text-gray-600">Obteniendo datos de la base de datos...</p>
            {currentUser && (
              <p className="text-sm text-gray-500 mt-2">
                Usuario actual: {currentUser.name} ({currentUser.role})
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Enhanced authentication error with more details
  if (!authIsAuthenticated || !authUser) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Error de autenticación:</strong> Necesitas iniciar sesión para acceder a esta sección.
            <div className="mt-4">
              <Button onClick={() => window.location.href = '/auth'} size="sm">
                Ir a Login
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Enhanced permission error with debugging info - only show if we have a currentUser
  if (currentUser && !canManageUsers) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <strong>Acceso restringido:</strong> Solo los administradores pueden gestionar usuarios.
            <div className="mt-2 text-sm space-y-1">
              <p>Tu rol actual: <span className="font-medium">{currentUser?.role || 'No definido'}</span></p>
              <p>Usuario: <span className="font-medium">{currentUser?.name || 'Desconocido'}</span></p>
              <p>Email: <span className="font-medium">{currentUser?.email || authUser?.email}</span></p>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => window.location.href = '/'} size="sm" variant="outline">
                Volver al inicio
              </Button>
              <Button onClick={() => refetchUsers()} size="sm" variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Reintentar
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Enhanced empty state
  if (users.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>No se encontraron usuarios</strong>
            <p className="mt-2">
              Esto puede deberse a problemas de permisos o conectividad con la base de datos.
            </p>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => refetchUsers()} size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Reintentar
              </Button>
              <Button onClick={() => setIsCreateDialogOpen(true)} size="sm" variant="outline">
                Crear Usuario
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Enhanced header with refresh button */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
          <p className="text-gray-600">
            {users.length} usuario{users.length !== 1 ? 's' : ''} encontrado{users.length !== 1 ? 's' : ''}
            {usersLoading && " (actualizando...)"}
          </p>
        </div>
        <Button onClick={() => refetchUsers()} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Stats Cards */}
      <UserStatsCards users={users} />

      {/* Header with actions and filters */}
      <UserFilters
        filteredUsers={filteredUsers}
        filterRole={filterRole}
        setFilterRole={setFilterRole}
        setIsCreateDialogOpen={setIsCreateDialogOpen}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        assignmentStatusFilter={assignmentStatusFilter}
        setAssignmentStatusFilter={setAssignmentStatusFilter}
        activeFiltersCount={activeFiltersCount}
        onClearAllFilters={clearAllFilters}
      />

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Cursos Inscritos</TableHead>
                <TableHead>Fecha de Registro</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <UserTableRow
                  key={user.id}
                  user={user}
                  currentUser={currentUser}
                  assignments={assignments}
                  updating={updating}
                  onEdit={openEditDialog}
                  onAssignCourse={openAssignCourseDialog}
                  onUnassignCourse={openUnassignCourseDialog}
                  onDelete={handleDeleteUser}
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Empty state for filtered results */}
      {filteredUsers.length === 0 && users.length > 0 && (
        <div className="text-center py-12">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron usuarios</h3>
          <p className="text-gray-600 mb-6">
            No hay usuarios que coincidan con los filtros aplicados.
          </p>
          <Button onClick={clearAllFilters} variant="outline">
            Limpiar filtros
          </Button>
        </div>
      )}

      {/* All Dialogs - Updated with proper types */}
      <UserDialogs
        isCreateDialogOpen={isCreateDialogOpen}
        setIsCreateDialogOpen={setIsCreateDialogOpen}
        newUser={newUser}
        setNewUser={setNewUser}
        onCreateUser={handleCreateUser}
        isEditDialogOpen={isEditDialogOpen}
        setIsEditDialogOpen={setIsEditDialogOpen}
        editingUser={editingUser}
        setEditingUser={setEditingUser}
        onEditUser={handleEditUser}
        isAssignCourseDialogOpen={isAssignCourseDialogOpen}
        setIsAssignCourseDialogOpen={setIsAssignCourseDialogOpen}
        assigningUser={assigningUser}
        selectedCourse={selectedCourse}
        setSelectedCourse={setSelectedCourse}
        courseDuration={courseDuration}
        setCourseDuration={setCourseDuration}
        courseDurationUnit={courseDurationUnit}
        setCourseDurationUnit={setCourseDurationUnit}
        availableCourses={availableSupabaseCourses}
        onAssignCourse={handleAssignCourse}
        isUnassignCourseDialogOpen={isUnassignCourseDialogOpen}
        setIsUnassignCourseDialogOpen={setIsUnassignCourseDialogOpen}
        unassigningUser={unassigningUser}
        selectedUnassignCourse={selectedUnassignCourse}
        setSelectedUnassignCourse={setSelectedUnassignCourse}
        getUserEnrolledCourses={getUserEnrolledCourses}
        onUnassignCourse={handleUnassignCourse}
      />
    </div>
  );
};

export default UserManagementPage;
