
import { Button } from "@/components/ui/button";
import { Trophy, CheckCircle, List, Home, BookCheck } from "lucide-react";

interface CourseCompletionActionsProps {
  isApproved: boolean;
  alreadyCompleted: boolean;
  onFinishCourse: () => void;
  onBackToCourses: () => void;
  isLessonOnlyCourse: boolean;
}

export const CourseCompletionActions = ({
  isApproved,
  alreadyCompleted,
  onFinishCourse,
  onBackToCourses,
  isLessonOnlyCourse
}: CourseCompletionActionsProps) => {
  const getButtonStyle = () => {
    if (isLessonOnlyCourse) {
      return 'bg-blue-600 hover:bg-blue-700';
    } else {
      return isApproved 
        ? 'bg-green-600 hover:bg-green-700' 
        : 'bg-red-600 hover:bg-red-700';
    }
  };

  const getButtonContent = () => {
    if (isLessonOnlyCourse) {
      return (
        <>
          <BookCheck className="h-4 w-4 mr-1 md:mr-2" />
          <span className="sm:hidden">Finalizar Completado</span>
          <span className="hidden sm:inline">Finalizar Curso Completado</span>
        </>
      );
    } else {
      return isApproved ? (
        <>
          <Trophy className="h-4 w-4 mr-1 md:mr-2" />
          <span className="sm:hidden">Finalizar Aprobado</span>
          <span className="hidden sm:inline">Finalizar Curso Aprobado</span>
        </>
      ) : (
        <>
          <CheckCircle className="h-4 w-4 mr-1 md:mr-2" />
          <span className="sm:hidden">Finalizar</span>
          <span className="hidden sm:inline">Finalizar Curso</span>
        </>
      );
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      {!alreadyCompleted ? (
        <>
          <Button
            onClick={onFinishCourse}
            size="sm"
            className={`w-full sm:w-auto text-xs md:text-sm ${getButtonStyle()}`}
          >
            {getButtonContent()}
          </Button>
          <Button 
            onClick={onBackToCourses} 
            size="sm" 
            variant="outline"
            className="w-full sm:w-auto text-xs md:text-sm"
          >
            <List className="h-4 w-4 mr-1 md:mr-2" />
            <span className="sm:hidden">Mis Cursos</span>
            <span className="hidden sm:inline">Ver Mis Cursos</span>
          </Button>
        </>
      ) : (
        <Button 
          onClick={onBackToCourses} 
          size="sm" 
          variant="default"
          className="w-full sm:w-auto text-xs md:text-sm"
        >
          <Home className="h-4 w-4 mr-1 md:mr-2" />
          <span className="sm:hidden">Mis Cursos</span>
          <span className="hidden sm:inline">Ir a Mis Cursos</span>
        </Button>
      )}
    </div>
  );
};
