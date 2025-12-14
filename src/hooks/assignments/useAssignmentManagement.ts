
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useDateCalculator } from "./useDateCalculator";
import { Assignment } from "@/contexts/types";

interface UseAssignmentManagementProps {
  assignments: Assignment[];
  assignCourse: (courseId: string, studentId: string, expiresAt?: Date) => void;
  unassignCourse: (courseId: string, studentId: string) => void;
}

export const useAssignmentManagement = ({
  assignments,
  assignCourse,
  unassignCourse,
}: UseAssignmentManagementProps) => {
  const { toast } = useToast();
  const { calculateExpirationDate } = useDateCalculator();
  
  const [newAssignment, setNewAssignment] = useState({
    courseId: '',
    studentId: '',
    duration: '',
    durationUnit: 'days',
  });

  const handleCreateAssignment = () => {
    if (!newAssignment.courseId || !newAssignment.studentId) {
      toast({
        title: "Error",
        description: "Por favor selecciona un curso y un estudiante",
        variant: "destructive",
      });
      return;
    }

    const existingAssignment = assignments.find(
      a => a.courseId === newAssignment.courseId && 
           a.studentId === newAssignment.studentId &&
           a.status === 'active'
    );

    if (existingAssignment) {
      toast({
        title: "Error",
        description: "Este estudiante ya está asignado a este curso",
        variant: "destructive",
      });
      return;
    }

    // Calculate expiration date if duration is provided
    let expiresAt: Date | undefined = undefined;
    if (newAssignment.duration && parseInt(newAssignment.duration) > 0) {
      expiresAt = calculateExpirationDate(parseInt(newAssignment.duration), newAssignment.durationUnit);
      console.log('Creating assignment with expiration:', {
        duration: newAssignment.duration,
        unit: newAssignment.durationUnit,
        expiresAt: expiresAt.toISOString()
      });
    }

    // Call the assignCourse function with the expiration date
    assignCourse(newAssignment.courseId, newAssignment.studentId, expiresAt);

    toast({
      title: "Éxito",
      description: "Asignación creada exitosamente",
    });

    setNewAssignment({
      courseId: '',
      studentId: '',
      duration: '',
      durationUnit: 'days',
    });

    return true; // Success indicator
  };

  const handleRemoveAssignment = (courseId: string, studentId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta asignación?')) {
      unassignCourse(courseId, studentId);
      toast({
        title: "Éxito",
        description: "Asignación eliminada exitosamente",
      });
    }
  };

  return {
    newAssignment,
    setNewAssignment,
    handleCreateAssignment,
    handleRemoveAssignment,
  };
};
