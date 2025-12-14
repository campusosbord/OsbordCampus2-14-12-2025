
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Book, User, Users, Trophy, CheckCircle, XCircle, AlertTriangle, Clock, Loader2 } from "lucide-react";
import { CourseStatusIndicator } from "./CourseStatusIndicator";
import { CourseActions } from "./CourseActions";
import { CourseCardBadges } from "./CourseCardBadges";

interface CourseCardProps {
  course: any; 
  currentUser: any;
  isCompleted: boolean;
  courseGrade: number | null;
  isApproved: boolean | null;
  isExpired: boolean;
  daysRemaining: number | null;
  remainingTime?: {
    days?: number;
    hours?: number;
    minutes?: number;
    expired: boolean;
  } | null;
  canEditCourse: boolean;
  onDeleteCourse: (courseId: string) => void;
  isLoading?: boolean;
}

export const CourseCard = ({
  course,
  currentUser,
  isCompleted,
  courseGrade,
  isApproved,
  isExpired,
  daysRemaining,
  remainingTime,
  canEditCourse,
  onDeleteCourse,
  isLoading = false
}: CourseCardProps) => {
  const hasStudentRestrictions = currentUser && (
    (course.students.includes(currentUser.id) && course.instructor !== currentUser.id) ||
    (remainingTime !== null)
  );

  const getCardStyling = () => {
    if (isExpired) {
      return 'bg-red-50 border-red-300 ring-2 ring-red-200 shadow-lg';
    }
    if (isCompleted && isApproved) {
      return 'bg-green-50 border-green-200 ring-2 ring-green-100';
    }
    if (isCompleted && isApproved === false) {
      return 'bg-red-50 border-red-200 ring-2 ring-red-100';
    }
    return 'hover:shadow-lg';
  };

  const formatRemainingTime = () => {
    if (!remainingTime) return null;
    
    if (remainingTime.expired) {
      return 'EXPIRADO';
    }
    
    if (remainingTime.days && remainingTime.days > 0) {
      return `${remainingTime.days}d ${remainingTime.hours || 0}h`;
    } else if (remainingTime.hours && remainingTime.hours > 0) {
      return `${remainingTime.hours}h ${remainingTime.minutes || 0}m`;
    } else if (remainingTime.minutes && remainingTime.minutes > 0) {
      return `${remainingTime.minutes}m`;
    } else {
      return 'Menos de 1m';
    }
  };

  const totalLessons = course.modules.reduce((total: number, module: any) => total + (module.lessons?.length || 0), 0);
  const hasTimeAssignment = remainingTime !== null;
  const shouldShowTimer = currentUser && hasTimeAssignment && !isCompleted;

  return (
    <Card className={`min-h-[350px] ${getCardStyling()}`}>
      <div className="h-full flex flex-col">
        <CardHeader className="pb-2 flex-shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              {course.coverImage && (
                <img 
                  src={course.coverImage} 
                  alt={course.title}
                  className="w-full h-24 object-cover rounded-md mb-2"
                />
              )}
              
              <div className="flex items-center gap-1 mb-1">
              <CardTitle className={`text-base ${isExpired ? 'text-red-800' : ''}`}>
                {course.title}
              </CardTitle>
                {isExpired && <AlertTriangle className="h-4 w-4 text-red-600" />}
                {isCompleted && !isExpired && !isLoading && (
                  <div className="flex items-center gap-1">
                    {isApproved ? (
                      <>
                        <Trophy className="h-4 w-4 text-green-600" />
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </>
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                  </div>
                )}
                {isCompleted && isLoading && (
                  <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                )}
              </div>
              
              <p className={`text-sm leading-snug line-clamp-2 ${isExpired ? 'text-red-600' : 'text-gray-600'}`}>
                {course.description}
              </p>
              
              {isCompleted && !isLoading && courseGrade !== null && (
                <div className={`mt-2 text-sm font-semibold ${
                  isApproved ? 'text-green-700' : 'text-red-700'
                }`}>
                  Calificación: {courseGrade}%
                </div>
              )}

              {isExpired && (
                <div className="mt-2 p-1 bg-red-100 border border-red-300 rounded-lg">
                  <p className="text-xs font-semibold text-red-800 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Curso Expirado
                  </p>
                </div>
              )}
            </div>
            <div className="ml-2">
              <Book className={`h-5 w-5 ${
                isExpired ? 'text-red-600' : 
                isCompleted ? (isApproved ? 'text-green-600' : 'text-red-600') : 'text-gray-400'
              }`} />
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 flex flex-col py-2 px-3">
          <div className="flex-1 space-y-2">
            {currentUser?.role === 'instructor' && (
              <div className="flex items-center justify-center gap-1 p-1 bg-blue-100 rounded-lg">
                <span className="text-xs font-semibold text-blue-800">
                  {course.instructor === currentUser.id ? 'Instructor' : 'Estudiante'}
                </span>
              </div>
            )}

            <CourseStatusIndicator
              isExpired={isExpired}
              isCompleted={isCompleted}
              isApproved={isApproved}
              courseGrade={courseGrade}
              daysRemaining={daysRemaining}
              remainingTime={remainingTime}
              currentUserRole={currentUser?.role}
              courseInstructor={course.instructor}
              currentUserId={currentUser?.id}
              isLoading={isLoading}
            />
            
            <div className="flex items-center gap-1 text-sm leading-relaxed text-gray-600">
              <User className="h-3.5 w-3.5" />
              <span>{course.instructorName}</span>
            </div>
            
            <div className="flex items-center gap-1 text-sm leading-relaxed text-gray-600">
              <Users className="h-3.5 w-3.5" />
              <span>{course.students.length} estudiante{course.students.length !== 1 ? 's' : ''}</span>
            </div>
            
            {shouldShowTimer && (
              <div className={`flex items-center gap-1 text-xs p-1 rounded-lg ${
                remainingTime?.expired ? 'bg-red-100 text-red-700' : 
                (remainingTime?.days || 0) === 0 && (remainingTime?.hours || 0) < 24 ? 'bg-yellow-100 text-yellow-700' :
                'bg-blue-100 text-blue-700'
              }`}>
                <Clock className="h-3 w-3" />
                <span className="font-medium">
                  {remainingTime?.expired ? 'EXPIRADO' : `${formatRemainingTime()}`}
                </span>
              </div>
            )}
            
            <CourseCardBadges
              course={course}
              isExpired={isExpired}
              isCompleted={isCompleted}
              isApproved={isApproved}
            />

            <div className="text-sm leading-relaxed text-gray-500">
              <p>{course.modules.length} módulo{course.modules.length !== 1 ? 's' : ''}</p>
              <p>{totalLessons} lección{totalLessons !== 1 ? 'es' : ''}</p>
            </div>
            
            {course.duration && (
              <p className="text-sm leading-relaxed text-gray-500">{course.duration}</p>
            )}
          </div>

          <div className="mt-auto pt-2">
            <CourseActions
              course={course}
              isCompleted={isCompleted}
              isApproved={isApproved}
              isExpired={isExpired}
              isStudentRole={!!hasStudentRestrictions}
              canEditCourse={canEditCourse}
              currentUserRole={currentUser?.role}
              onDeleteCourse={onDeleteCourse}
            />
          </div>
        </CardContent>
      </div>
    </Card>
  );
};
