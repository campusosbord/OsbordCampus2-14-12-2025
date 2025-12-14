
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { devLog } from "@/utils/logger";
import { useCourseAccess } from "@/hooks/useCourseAccess";
import type { Course } from "@/contexts/LMSContext";

interface CourseActionsProps {
  course: Course;
  isCompleted: boolean;
  isApproved: boolean | null;
  isExpired: boolean;
  isStudentRole: boolean;
  canEditCourse: boolean;
  currentUserRole?: string;
  onDeleteCourse: (courseId: string) => void;
}

export const CourseActions = ({
  course,
  isCompleted,
  isApproved,
  isExpired,
  isStudentRole,
  canEditCourse,
  currentUserRole,
  onDeleteCourse
}: CourseActionsProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { shouldBlockAccess, isInstructorAccess, isAdminAccess } = useCourseAccess(course.id);

  devLog.debug('CourseActions access check with enhanced privileges', {
    courseId: course.id,
    courseName: course.title,
    isExpired,
    isStudentRole,
    isCompleted,
    isApproved,
    isAdminAccess,
    isInstructorAccess,
    canEditCourse,
    shouldBlockAccess,
    currentUserRole
  });

  const getViewButtonText = () => {
    if (shouldBlockAccess) return 'Sin Acceso';
    if (isAdminAccess) return 'Ver Curso (Admin)';
    if (isInstructorAccess) return 'Ver Curso (Instructor)';
    if (isCompleted) return 'Revisar';
    if (isStudentRole) return 'Estudiar';
    return currentUserRole === 'student' ? 'Estudiar' : 'Ver Curso';
  };

  const getViewButtonStyle = () => {
    if (shouldBlockAccess) {
      return 'opacity-50 cursor-not-allowed bg-gray-300 hover:bg-gray-300';
    }
    if (isAdminAccess) {
      return 'border-purple-300 text-purple-700 hover:bg-purple-100 hover:text-purple-800 transition-colors duration-200';
    }
    if (isInstructorAccess) {
      return 'border-blue-300 text-blue-700 hover:bg-blue-100 hover:text-blue-800 transition-colors duration-200';
    }
    if (isCompleted) {
      return isApproved 
        ? 'border-green-300 text-green-700 hover:bg-green-100 hover:text-green-800 transition-colors duration-200' 
        : 'border-red-300 text-red-700 hover:bg-red-100 hover:text-red-800 transition-colors duration-200';
    }
    return '';
  };

  const handleViewClick = () => {
    // Admins always get access
    if (isAdminAccess) {
      devLog.success('Admin access granted', {
        courseId: course.id,
        courseName: course.title,
        userRole: currentUserRole
      });
      navigate(`/courses/${course.id}/view`);
      return;
    }

    // Course instructors always get access
    if (isInstructorAccess) {
      devLog.success('Instructor access granted to own course', {
        courseId: course.id,
        courseName: course.title,
        userRole: currentUserRole,
        canEditCourse
      });
      navigate(`/courses/${course.id}/view`);
      return;
    }

    // Block access for regular students with expired assignments
    if (shouldBlockAccess) {
      devLog.warning('Access BLOCKED', {
        courseId: course.id,
        courseName: course.title,
        isExpired,
        isStudentRole,
        isCompleted,
        isApproved,
        blockReason: 'Access denied'
      });
      
      const completionStatus = isCompleted 
        ? (isApproved ? 'completado y aprobado' : 'completado pero reprobado')
        : 'no completado';
      
      toast({
        title: "Acceso Denegado",
        description: `No tienes acceso al curso "${course.title}". Estado: ${completionStatus}. Contacta con tu instructor.`,
        variant: "destructive",
      });
      return;
    }

    devLog.success('Access granted', {
      courseId: course.id,
      courseName: course.title,
      isStudentRole,
      isCompleted
    });

    navigate(`/courses/${course.id}/view`);
  };

  return (
    <div className="flex gap-2">
      <Button 
        variant={isAdminAccess || isInstructorAccess ? "outline" : (isCompleted ? "outline" : "default")}
        size="sm" 
        onClick={handleViewClick}
        disabled={shouldBlockAccess}
        className={`flex-1 ${getViewButtonStyle()}`}
      >
        <Eye className="h-4 w-4 mr-2" />
        {getViewButtonText()}
      </Button>

      {canEditCourse && (
        <>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(`/courses/${course.id}/edit`)}
          >
            Editar
          </Button>
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={() => onDeleteCourse(course.id)}
          >
            Eliminar
          </Button>
        </>
      )}
    </div>
  );
};
