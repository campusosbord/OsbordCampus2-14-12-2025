import React, { useState, useMemo } from 'react';
import { LMSLayout } from '@/components/LMSLayout';
import { AssignmentList } from '@/components/assignments/AssignmentList';
import { AssignmentFilters } from '@/components/assignments/AssignmentFilters';
import { AssignmentStatsCards } from '@/components/assignments/AssignmentStatsCards';
import { CreateAssignmentDialog } from '@/components/assignments/CreateAssignmentDialog';
import { EmailReconciliationPanel } from '@/components/assignments/EmailReconciliationPanel';
import { Button } from '@/components/ui/button';
import { Plus, Mail } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUserRole } from '@/hooks/useUserRole';
import { useSupabaseAssignmentsOptimized } from '@/hooks/supabase/useSupabaseAssignmentsOptimized';
import { useSupabaseCoursesLight } from '@/hooks/supabase/useSupabaseCoursesLight';
import { useSupabaseUsersLazy } from '@/hooks/supabase/useSupabaseUsersLazy';
import { useAssignmentFilters } from '@/hooks/assignments/useAssignmentFilters';
import { useAssignmentManagement } from '@/hooks/assignments/useAssignmentManagement';
import { useGlobalScrollDisable } from '@/hooks/useGlobalScrollDisable';
import { AssignmentBulkActionsBar } from '@/components/assignments/AssignmentBulkActionsBar';

const Assignments = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedAssignments, setSelectedAssignments] = useState<string[]>([]);
  const { isAdmin } = useUserRole();
  
  // Usar el hook para deshabilitar scroll cuando el modal está abierto
  useGlobalScrollDisable(isCreateDialogOpen, 1000);
  
  // OPTIMIZED: Use lightweight hooks instead of heavy ones
  const { 
    assignments: optimizedAssignments, 
    loading: assignmentsLoading, 
    deleteAssignment,
    updateAssignmentStatus,
    createAssignment
  } = useSupabaseAssignmentsOptimized();

  const { courses: lightCourses, loading: coursesLoading } = useSupabaseCoursesLight();
  const { users: lazyUsers, loading: usersLoading, loadUsers } = useSupabaseUsersLazy();

  // Loading state - only critical data blocks the UI
  const loading = assignmentsLoading || coursesLoading;

  // Transform and memoize assignments to prevent unnecessary re-renders
  const assignments = useMemo(() => {
    return optimizedAssignments.map(assignment => ({
      id: assignment.id,
      courseId: assignment.course_id,
      studentId: assignment.student_id,
      courseName: assignment.course_title,
      studentName: assignment.student_name,
      assignedAt: new Date(assignment.assigned_at),
      status: assignment.status as 'active' | 'completed' | 'cancelled' | 'expired',
      expiresAt: assignment.expires_at ? new Date(assignment.expires_at) : undefined,
      duration: assignment.expires_at ? 
        Math.ceil((new Date(assignment.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 
        undefined,
    }));
  }, [optimizedAssignments]);

  // Transform courses - only get published ones and map to expected format
  const publishedCourses = useMemo(() => {
    return lightCourses.map(course => ({
      id: course.id,
      title: course.title,
      description: '',
      instructor: '',
      instructorName: course.instructor_name,
      duration: '1 días',
      category: '',
      coverImage: '',
      thumbnail: '',
      students: [],
      modules: [],
      createdAt: new Date(),
      published: course.published,
      passingGrade: 70,
    }));
  }, [lightCourses]);

  // Transform users - only get students and map to expected format
  const students = useMemo(() => {
    return lazyUsers.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as 'admin' | 'instructor' | 'student',
      avatar: undefined,
      enrolledCourses: [],
      createdAt: new Date(),
    }));
  }, [lazyUsers]);

  // Use the assignment filters hook for proper state management
  const {
    filterStatus,
    setFilterStatus,
    searchTerm,
    setSearchTerm,
    includeCancelled,
    setIncludeCancelled,
    filteredAssignments,
    getStatusCounts,
  } = useAssignmentFilters(assignments);

  // Use assignment management hook
  const {
    newAssignment,
    setNewAssignment,
    handleCreateAssignment,
    handleRemoveAssignment,
  } = useAssignmentManagement({
    assignments,
    assignCourse: async (courseId: string, studentId: string, expiresAt?: Date) => {
      const assignmentData = {
        course_id: courseId,
        student_id: studentId,
        expires_at: expiresAt?.toISOString(),
      };
      
      const result = await createAssignment(assignmentData);
      if (!result.error) {
        setIsCreateDialogOpen(false);
      }
    },
    unassignCourse: async (courseId: string, studentId: string) => {
      const assignment = assignments.find(a => 
        a.courseId === courseId && a.studentId === studentId
      );
      if (assignment) {
        await deleteAssignment(assignment.id);
      }
    }
  });

  const handleSelectAssignment = (assignmentId: string, checked: boolean) => {
    setSelectedAssignments(prev => 
      checked 
        ? [...prev, assignmentId]
        : prev.filter(id => id !== assignmentId)
    );
  };

  // NEW: Bulk actions handlers
  const handleSelectAll = () => {
    const allFilteredIds = filteredAssignments.map(a => a.id);
    setSelectedAssignments(allFilteredIds);
  };

  const handleDeselectAll = () => {
    setSelectedAssignments([]);
  };

  const handleDeleteSelected = async () => {
    try {
      // Delete all selected assignments
      const deletePromises = selectedAssignments.map(async (assignmentId) => {
        const assignment = assignments.find(a => a.id === assignmentId);
        if (assignment) {
          return deleteAssignment(assignment.id);
        }
      });

      await Promise.all(deletePromises);
      
      // Clear selections after deletion
      setSelectedAssignments([]);
    } catch (error) {
      console.error('Error deleting selected assignments:', error);
    }
  };

  const handleRemoveAssignmentById = async (courseId: string, studentId: string) => {
    // Find the assignment by courseId and studentId
    const assignment = assignments.find(a => 
      a.courseId === courseId && a.studentId === studentId
    );
    
    if (!assignment) {
      console.error('Assignment not found for deletion');
      return;
    }
    
    try {
      await deleteAssignment(assignment.id);
      // Remove from selected assignments if it was selected
      setSelectedAssignments(prev => prev.filter(id => id !== assignment.id));
    } catch (error) {
      console.error('Error deleting assignment:', error);
    }
  };

  const handleStatusChange = async (assignmentId: string, action: 'complete' | 'cancel' | 'reactivate') => {
    try {
      let newStatus: 'active' | 'completed' | 'cancelled' | 'expired';
      
      switch (action) {
        case 'complete':
          newStatus = 'completed';
          break;
        case 'cancel':
          newStatus = 'cancelled';
          break;
        case 'reactivate':
          newStatus = 'active';
          break;
      }
      
      await updateAssignmentStatus(assignmentId, newStatus);
    } catch (error) {
      console.error(`Error ${action}ing assignment:`, error);
    }
  };

  const handleCreateAssignmentDialog = () => {
    const success = handleCreateAssignment();
    if (success) {
      setIsCreateDialogOpen(false);
    }
  };

  // OPTIMIZED: Load users only when dialog opens
  const handleOpenDialog = () => {
    loadUsers(); // Lazy load users only when needed
    setIsCreateDialogOpen(true);
  };

  // Check if all filtered assignments are selected
  const isAllSelected = filteredAssignments.length > 0 && 
    filteredAssignments.every(assignment => selectedAssignments.includes(assignment.id));

  if (loading) {
    return (
      <LMSLayout title="Asignaciones">
        <div className="container mx-auto p-6 space-y-6">
          <div className="text-center">Cargando asignaciones...</div>
        </div>
      </LMSLayout>
    );
  }

  return (
    <LMSLayout title="Asignaciones">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Asignaciones</h1>
            <p className="text-muted-foreground">
              Gestiona las asignaciones de cursos a estudiantes
            </p>
          </div>
          <Button onClick={handleOpenDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Asignación
          </Button>
        </div>

        <Tabs defaultValue="assignments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="assignments">Asignaciones</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="email-management">
                <Mail className="mr-2 h-4 w-4" />
                Gestión de Emails
              </TabsTrigger>
            )}
          </TabsList>
          
          <TabsContent value="assignments" className="space-y-6">
            <AssignmentStatsCards assignments={assignments} />
            <AssignmentFilters 
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              includeCancelled={includeCancelled}
              setIncludeCancelled={setIncludeCancelled}
              statusCounts={getStatusCounts()}
            />
            
            {/* NEW: Bulk Actions Bar */}
            <AssignmentBulkActionsBar
              selectedCount={selectedAssignments.length}
              totalFilteredCount={filteredAssignments.length}
              onSelectAll={handleSelectAll}
              onDeselectAll={handleDeselectAll}
              onDeleteSelected={handleDeleteSelected}
              isAllSelected={isAllSelected}
            />
            
            <AssignmentList 
              assignments={filteredAssignments}
              selectedAssignments={selectedAssignments}
              onSelectAssignment={handleSelectAssignment}
              onRemoveAssignment={handleRemoveAssignmentById}
              onStatusChange={handleStatusChange}
            />
          </TabsContent>
          
          {isAdmin && (
            <TabsContent value="email-management">
              <EmailReconciliationPanel />
            </TabsContent>
          )}
        </Tabs>

        <CreateAssignmentDialog 
          isOpen={isCreateDialogOpen} 
          setIsOpen={setIsCreateDialogOpen}
          newAssignment={newAssignment}
          setNewAssignment={setNewAssignment}
          students={students}
          publishedCourses={publishedCourses}
          onCreateAssignment={handleCreateAssignmentDialog}
        />
      </div>
    </LMSLayout>
  );
};

export default Assignments;
