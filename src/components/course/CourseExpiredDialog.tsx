
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface CourseExpiredDialogProps {
  isOpen: boolean;
  courseName: string;
  onClose: () => void;
  isAdmin?: boolean; // NEW: Admin flag
}

export const CourseExpiredDialog = ({ 
  isOpen, 
  courseName, 
  onClose,
  isAdmin = false // NEW: Default to false
}: CourseExpiredDialogProps) => {
  const navigate = useNavigate();

  const handleGoToCourses = () => {
    onClose();
    navigate('/courses');
  };

  // NEW: Don't show dialog for admins at all
  if (isAdmin) {
    return null;
  }

  return (
    <AlertDialog open={isOpen}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="h-8 w-8 text-red-600" />
            <AlertDialogTitle className="text-xl text-red-800">
              Tiempo de Acceso Agotado
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-left space-y-3">
            <p className="text-gray-700">
              El tiempo asignado para completar el curso <strong>"{courseName}"</strong> ha expirado.
            </p>
            <p className="text-gray-700">
              Ya no puedes continuar accediendo al contenido de este curso.
            </p>
            <p className="text-sm text-gray-600">
              Si necesitas más tiempo para completar el curso, contacta con tu instructor o administrador.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction 
            onClick={handleGoToCourses}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            Ir a Lista de Cursos
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
