
import { AlertTriangle, Trophy, CheckCircle, XCircle, Clock, BookOpen, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CourseStatusIndicatorProps {
  isExpired: boolean;
  isCompleted: boolean;
  isApproved: boolean | null;
  courseGrade: number | null;
  daysRemaining: number | null;
  remainingTime?: {
    days?: number;
    hours?: number;
    minutes?: number;
    expired: boolean;
  } | null;
  currentUserRole?: string;
  courseInstructor: string;
  currentUserId?: string;
  isLoading?: boolean;
}

export const CourseStatusIndicator = ({
  isExpired,
  isCompleted,
  isApproved,
  courseGrade,
  daysRemaining,
  remainingTime,
  currentUserRole,
  courseInstructor,
  currentUserId,
  isLoading = false
}: CourseStatusIndicatorProps) => {
  // Show loading state for completed courses while data is being loaded
  if (isCompleted && isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 p-4 rounded-lg mb-4 border-2 bg-blue-50 border-blue-200">
        <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
        <div className="text-center">
          <span className="text-base font-bold text-blue-800 block">
            Cargando estado del curso...
          </span>
        </div>
      </div>
    );
  }

  // CRITICAL FIX: Check completion BEFORE expiration
  // Completed courses should show completion status with read-only mode indicator
  if (isCompleted) {
    return (
      <div className={`flex items-center justify-center gap-2 p-4 rounded-lg mb-4 border-2 ${
        isApproved ? 'bg-green-100 border-green-200' : 'bg-red-100 border-red-200'
      }`}>
        {isApproved ? (
          <Trophy className="h-6 w-6 text-green-700" />
        ) : (
          <XCircle className="h-6 w-6 text-red-700" />
        )}
        <div className="text-center">
          <span className={`text-base font-bold ${
            isApproved ? 'text-green-800' : 'text-red-800'
          } block`}>
            {isApproved ? '¡Curso Aprobado!' : 'Curso Reprobado'}
          </span>
          {courseGrade !== null && (
            <div className={`text-sm ${
              isApproved ? 'text-green-700' : 'text-red-700'
            }`}>
              Calificación Final: {courseGrade}%
            </div>
          )}
          {/* Show read-only mode indicator if not expired */}
          {!isExpired && (
            <div className="text-xs text-blue-600 mt-1">
              <BookOpen className="h-4 w-4 inline mr-1" />
              Modo Solo Lectura
            </div>
          )}
          {/* Show expiration notice if assignment has expired */}
          {isExpired && (
            <div className="text-xs text-red-600 mt-1">
              <AlertTriangle className="h-4 w-4 inline mr-1" />
              Tiempo de asignación expirado
            </div>
          )}
        </div>
      </div>
    );
  }

  // ONLY show expiration if course is not completed
  if (isExpired || (remainingTime && remainingTime.expired)) {
    return (
      <div className="flex items-center justify-center gap-2 p-4 bg-red-100 border-2 border-red-200 rounded-lg mb-4">
        <AlertTriangle className="h-6 w-6 text-red-700" />
        <div className="text-center">
          <span className="text-base font-bold text-red-800 block">Tiempo de Acceso Expirado</span>
          <span className="text-sm text-red-700">No puedes continuar con este curso</span>
        </div>
      </div>
    );
  }

  return null;
};
