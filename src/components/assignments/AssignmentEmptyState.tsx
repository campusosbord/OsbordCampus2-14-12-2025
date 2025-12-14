
import { BookUser } from "lucide-react";
import { CreateAssignmentDialog } from "./CreateAssignmentDialog";
import { User, Course } from "@/contexts/types";

interface AssignmentEmptyStateProps {
  searchTerm: string;
  filterStatus: string;
  isCreateDialogOpen: boolean;
  setIsCreateDialogOpen: (open: boolean) => void;
  newAssignment: {
    courseId: string;
    studentId: string;
    duration: string;
    durationUnit: string;
  };
  setNewAssignment: (assignment: any) => void;
  students: User[];
  publishedCourses: Course[];
  onCreateAssignment: () => void;
}

export const AssignmentEmptyState = ({
  searchTerm,
  filterStatus,
  isCreateDialogOpen,
  setIsCreateDialogOpen,
  newAssignment,
  setNewAssignment,
  students,
  publishedCourses,
  onCreateAssignment,
}: AssignmentEmptyStateProps) => {
  return (
    <div className="text-center py-12">
      <BookUser className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron asignaciones</h3>
      <p className="text-gray-600 mb-6">
        {searchTerm || filterStatus !== 'all'
          ? 'No hay asignaciones que coincidan con los filtros aplicados.'
          : 'No hay asignaciones registradas en el sistema.'
        }
      </p>
      <CreateAssignmentDialog
        isOpen={isCreateDialogOpen}
        setIsOpen={setIsCreateDialogOpen}
        newAssignment={newAssignment}
        setNewAssignment={setNewAssignment}
        students={students}
        publishedCourses={publishedCourses}
        onCreateAssignment={onCreateAssignment}
      />
    </div>
  );
};
