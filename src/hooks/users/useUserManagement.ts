import { useState, useMemo } from "react";
import { useLMS, type UserRole } from "@/contexts/LMSContext";
import { useToast } from "@/hooks/use-toast";
import { useDateCalculator } from "@/hooks/assignments/useDateCalculator";
import { getUserExpiredAssignments, getUserExpiringSoonAssignments } from "@/lib/utils";

export const useUserManagement = () => {
  const { currentUser, users, courses, assignments, addUser, updateUser, deleteUser, assignCourse, unassignCourse } = useLMS();
  const { toast } = useToast();
  const { calculateExpirationDate } = useDateCalculator();
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAssignCourseDialogOpen, setIsAssignCourseDialogOpen] = useState(false);
  const [isUnassignCourseDialogOpen, setIsUnassignCourseDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [assigningUser, setAssigningUser] = useState(null);
  const [unassigningUser, setUnassigningUser] = useState(null);
  const [filterRole, setFilterRole] = useState('all');
  
  // New search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState('all');

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'student' as UserRole,
    enrolledCourses: [],
  });

  const [selectedCourse, setSelectedCourse] = useState('');
  const [courseDuration, setCourseDuration] = useState('');
  const [courseDurationUnit, setCourseDurationUnit] = useState('days');
  const [selectedUnassignCourse, setSelectedUnassignCourse] = useState('');

  // Memoize filtered users with enhanced filtering
  const filteredUsers = useMemo(() => {
    let filtered = users;

    // Filter by role
    if (filterRole !== 'all') {
      filtered = filtered.filter(user => user.role === filterRole);
    }

    // Filter by search term (name or email)
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower)
      );
    }

    // Filter by assignment status
    if (assignmentStatusFilter !== 'all') {
      filtered = filtered.filter(user => {
        if (user.role !== 'student') return true; // Only filter students
        
        const expiredAssignments = getUserExpiredAssignments(user.id, assignments);
        const expiringSoonAssignments = getUserExpiringSoonAssignments(user.id, assignments);
        const activeAssignments = assignments.filter(a => 
          a.studentId === user.id && 
          a.status === 'active' && 
          (!a.expiresAt || new Date() < new Date(a.expiresAt))
        );

        switch (assignmentStatusFilter) {
          case 'expired':
            return expiredAssignments.length > 0;
          case 'expiring-soon':
            return expiringSoonAssignments.length > 0;
          case 'active':
            return activeAssignments.length > 0;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [users, filterRole, searchTerm, assignmentStatusFilter, assignments]);

  // Memoize available courses
  const availableCourses = useMemo(() => {
    return courses.filter(course => course.published);
  }, [courses]);

  // Calculate active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterRole !== 'all') count++;
    if (searchTerm.trim()) count++;
    if (assignmentStatusFilter !== 'all') count++;
    return count;
  }, [filterRole, searchTerm, assignmentStatusFilter]);

  // Clear all filters function
  const clearAllFilters = () => {
    setFilterRole('all');
    setSearchTerm('');
    setAssignmentStatusFilter('all');
  };

  const handleCreateUser = () => {
    if (!newUser.name || !newUser.email) {
      toast({
        title: "Error",
        description: "Por favor completa todos los campos obligatorios",
        variant: "destructive",
      });
      return;
    }

    // Check if email already exists
    if (users.some(user => user.email === newUser.email)) {
      toast({
        title: "Error",
        description: "Ya existe un usuario con este email",
        variant: "destructive",
      });
      return;
    }

    addUser(newUser);

    toast({
      title: "Éxito",
      description: "Usuario creado exitosamente",
    });

    setNewUser({
      name: '',
      email: '',
      role: 'student' as UserRole,
      enrolledCourses: [],
    });
    setIsCreateDialogOpen(false);
  };

  const handleEditUser = () => {
    if (!editingUser) return;

    updateUser(editingUser.id, editingUser);
    
    toast({
      title: "Éxito",
      description: "Usuario actualizado exitosamente",
    });

    setIsEditDialogOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser?.id) {
      toast({
        title: "Error",
        description: "No puedes eliminar tu propia cuenta",
        variant: "destructive",
      });
      return;
    }

    if (window.confirm('¿Estás seguro de que quieres eliminar este usuario?')) {
      deleteUser(userId);
      toast({
        title: "Éxito",
        description: "Usuario eliminado exitosamente",
      });
    }
  };

  const handleAssignCourse = () => {
    if (!assigningUser || !selectedCourse) {
      toast({
        title: "Error",
        description: "Por favor selecciona un curso",
        variant: "destructive",
      });
      return;
    }

    // Check if user is already enrolled
    if (assigningUser.enrolledCourses.includes(selectedCourse)) {
      toast({
        title: "Error",
        description: "El usuario ya está inscrito en este curso",
        variant: "destructive",
      });
      return;
    }

    // Calculate expiration date using the proper duration and unit
    const expiresAt = courseDuration ? calculateExpirationDate(parseInt(courseDuration), courseDurationUnit) : undefined;
    
    console.log('Asignando curso con configuración:', {
      courseId: selectedCourse,
      studentId: assigningUser.id,
      duration: courseDuration,
      unit: courseDurationUnit,
      calculatedExpiration: expiresAt?.toISOString(),
    });

    assignCourse(selectedCourse, assigningUser.id, expiresAt);
    
    const durationText = courseDuration ? ` con duración de ${courseDuration} ${courseDurationUnit}` : '';
    toast({
      title: "Éxito",
      description: `Curso asignado exitosamente${durationText}`,
    });

    setIsAssignCourseDialogOpen(false);
    setAssigningUser(null);
    setSelectedCourse('');
    setCourseDuration('');
  };

  const handleUnassignCourse = () => {
    if (!unassigningUser || !selectedUnassignCourse) {
      toast({
        title: "Error",
        description: "Por favor selecciona un curso para desasignar",
        variant: "destructive",
      });
      return;
    }

    unassignCourse(selectedUnassignCourse, unassigningUser.id);
    
    toast({
      title: "Éxito",
      description: "Curso desasignado exitosamente",
    });

    setIsUnassignCourseDialogOpen(false);
    setUnassigningUser(null);
    setSelectedUnassignCourse('');
  };

  const openEditDialog = (user) => {
    setEditingUser({ ...user });
    setIsEditDialogOpen(true);
  };

  const openAssignCourseDialog = (user) => {
    setAssigningUser(user);
    setIsAssignCourseDialogOpen(true);
  };

  const openUnassignCourseDialog = (user) => {
    setUnassigningUser(user);
    setIsUnassignCourseDialogOpen(true);
  };

  // Get user's enrolled courses for unassignment
  const getUserEnrolledCourses = (user) => {
    return courses.filter(course => user.enrolledCourses.includes(course.id));
  };

  return {
    // State
    currentUser,
    users,
    courses,
    assignments,
    filteredUsers,
    availableCourses,
    filterRole,
    setFilterRole,
    searchTerm,
    setSearchTerm,
    assignmentStatusFilter,
    setAssignmentStatusFilter,
    activeFiltersCount,
    clearAllFilters,
    
    // Dialog states
    isCreateDialogOpen,
    setIsCreateDialogOpen,
    isEditDialogOpen,
    setIsEditDialogOpen,
    isAssignCourseDialogOpen,
    setIsAssignCourseDialogOpen,
    isUnassignCourseDialogOpen,
    setIsUnassignCourseDialogOpen,
    
    // Form data
    newUser,
    setNewUser,
    editingUser,
    setEditingUser,
    assigningUser,
    unassigningUser,
    selectedCourse,
    setSelectedCourse,
    courseDuration,
    setCourseDuration,
    courseDurationUnit,
    setCourseDurationUnit,
    selectedUnassignCourse,
    setSelectedUnassignCourse,
    
    // Actions
    handleCreateUser,
    handleEditUser,
    handleDeleteUser,
    handleAssignCourse,
    handleUnassignCourse,
    openEditDialog,
    openAssignCourseDialog,
    openUnassignCourseDialog,
    getUserEnrolledCourses,
  };
};
