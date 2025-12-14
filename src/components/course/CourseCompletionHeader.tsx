
import { Card, CardContent } from "@/components/ui/card";
import { Trophy, XCircle, BookCheck } from "lucide-react";

interface CourseCompletionHeaderProps {
  isApproved: boolean;
  courseGrade: number;
  passingGrade: number;
  courseTitle: string;
  courseDescription: string;
  isLessonOnlyCourse: boolean;
}

export const CourseCompletionHeader = ({
  isApproved,
  courseGrade,
  passingGrade,
  courseTitle,
  courseDescription,
  isLessonOnlyCourse
}: CourseCompletionHeaderProps) => {
  // FIXED: Different styling and content for lesson-only courses
  const getCardStyles = () => {
    if (isLessonOnlyCourse) {
      return isApproved 
        ? 'bg-blue-50 border-blue-200' 
        : 'bg-gray-50 border-gray-200';
    } else {
      return isApproved 
        ? 'bg-green-50 border-green-200' 
        : 'bg-red-50 border-red-200';
    }
  };

  const getIcon = () => {
    if (isLessonOnlyCourse) {
      return <BookCheck className="h-16 w-16 text-blue-500 mx-auto mb-4" />;
    } else {
      return isApproved ? (
        <Trophy className="h-16 w-16 text-green-500 mx-auto mb-4" />
      ) : (
        <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
      );
    }
  };

  const getTitle = () => {
    if (isLessonOnlyCourse) {
      return isApproved ? '¡COMPLETADO!' : 'EN PROGRESO';
    } else {
      return isApproved ? '¡APROBADO!' : 'REPROBADO';
    }
  };

  const getTitleColor = () => {
    if (isLessonOnlyCourse) {
      return isApproved ? 'text-blue-800' : 'text-gray-800';
    } else {
      return isApproved ? 'text-green-800' : 'text-red-800';
    }
  };

  const getGradeColor = () => {
    if (isLessonOnlyCourse) {
      return isApproved ? 'text-blue-600' : 'text-gray-600';
    } else {
      return isApproved ? 'text-green-600' : 'text-red-600';
    }
  };

  const getSubtextColor = () => {
    if (isLessonOnlyCourse) {
      return isApproved ? 'text-blue-600' : 'text-gray-600';
    } else {
      return isApproved ? 'text-green-600' : 'text-red-600';
    }
  };

  const getCongratulationsMessage = () => {
    if (isLessonOnlyCourse && isApproved) {
      return "¡Felicitaciones! Has completado todas las lecciones del curso exitosamente.";
    } else if (!isLessonOnlyCourse && isApproved) {
      return "¡Felicitaciones! Has completado exitosamente el curso.";
    }
    return null;
  };

  return (
    <>
      {/* Resultado Principal */}
      <Card className={getCardStyles()}>
        <CardContent className="pt-6 text-center">
          {getIcon()}
          
          <h3 className={`text-2xl font-bold mb-2 ${getTitleColor()}`}>
            {getTitle()}
          </h3>
          
          {/* FIXED: Only show grade for courses with exams */}
          {!isLessonOnlyCourse && (
            <div className={`text-4xl font-bold mb-2 ${getGradeColor()}`}>
              {courseGrade}%
            </div>
          )}
          
          {/* FIXED: Different messaging for lesson-only courses */}
          {isLessonOnlyCourse ? (
            <p className={`text-sm ${getSubtextColor()}`}>
              {isApproved ? 'Todas las lecciones completadas' : 'Aún hay lecciones por completar'}
            </p>
          ) : (
            <p className={`text-sm ${getSubtextColor()}`}>
              Nota mínima requerida: {passingGrade}%
            </p>
          )}
          
          {getCongratulationsMessage() && (
            <p className={`text-sm mt-2 font-medium ${getSubtextColor()}`}>
              {getCongratulationsMessage()}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Información del Curso */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="text-lg font-semibold">{courseTitle}</h4>
          </div>
          <p className="text-muted-foreground">{courseDescription}</p>
        </CardContent>
      </Card>
    </>
  );
};
