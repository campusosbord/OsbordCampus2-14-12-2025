import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Trophy, CheckCircle, XCircle, BookCheck, Clock, AlertTriangle } from "lucide-react";
import { useLMS } from "@/contexts/LMSContext";
import { CourseCompletionModal } from "./CourseCompletionModal";
import { useExamCompletionRequirements } from "@/hooks/exam/useExamCompletionRequirements";
import { devLog } from "@/utils/logger";
import { 
  hasPassedLatestLiveClass, 
  courseHasLiveClasses, 
  formatLatestLiveClassDate,
  getTimeUntilLatestLiveClass 
} from "@/utils/liveClassUtils";
import type { Course } from "@/contexts/LMSContext";

interface FinishCourseButtonProps {
  courseId: string;
  courseName: string;
  isCompleted: boolean;
  courseGrade: number;
  passingGrade: number;
  course: Course;
  completedLessons: string[];
  completedExams?: string[];
  examResults: any[];
  courseTimer: {
    elapsedTime: number;
    formattedTime: string;
    formattedTimeForCompletion: string;
    resetTimer: () => void;
    stopTimer: () => void;
  };
}

export const FinishCourseButton = ({
  courseId,
  courseName,
  isCompleted,
  courseGrade,
  passingGrade,
  course,
  completedLessons,
  completedExams = [],
  examResults,
  courseTimer
}: FinishCourseButtonProps) => {
  const { currentUser, isStudentCourseCompleted } = useLMS();
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const alreadyCompleted = currentUser ? isStudentCourseCompleted(currentUser.id, courseId) : false;

  // Extract course structure information
  const totalLessons = course.modules.reduce((total, module) => total + module.lessons.length, 0);
  const totalExams = course.modules.reduce((total, module) => total + module.exams.length, 0);
  
  const isLessonOnlyCourse = totalExams === 0 && totalLessons > 0;
  const isExamOnlyCourse = totalLessons === 0 && totalExams > 0;
  
  // Check lesson completion
  const allLessonsCompleted = totalLessons === 0 || completedLessons.length >= totalLessons;
  
  // Use the exam completion requirements hook with enhanced debugging
  const examRequirements = useExamCompletionRequirements(
    course.modules,
    examResults,
    currentUser?.id || '',
    passingGrade
  );

  // Debug logging for exam requirements
  console.log('🔍 FinishCourseButton - Exam Requirements Debug:', {
    courseId,
    courseName,
    examRequirements,
    modules: course.modules.map(m => ({ 
      id: m.id, 
      title: m.title, 
      exams: m.exams.map(e => ({ id: e.id, title: e.title }))
    })),
    examResults: examResults.map(r => ({ 
      examId: r.examId, 
      percentage: r.percentage,
      studentId: r.studentId?.substring(0, 8) + '...'
    })),
    currentUserId: currentUser?.id?.substring(0, 8) + '...'
  });

  // Live class logic
  const hasLiveClasses = courseHasLiveClasses(course);
  const passedLiveClassDeadline = hasPassedLatestLiveClass(course);

  // Calculate basic content completion
  const basicContentCompleted = useMemo(() => {
    if (isLessonOnlyCourse) {
      return allLessonsCompleted;
    } else if (isExamOnlyCourse) {
      return examRequirements.canFinishCourse;
    } else if (totalLessons > 0 && totalExams > 0) {
      // Mixed course: need lessons completed AND exam requirements met
      return allLessonsCompleted && examRequirements.canFinishCourse;
    } else {
      // Course with only live classes
      return true;
    }
  }, [isLessonOnlyCourse, isExamOnlyCourse, allLessonsCompleted, examRequirements.canFinishCourse, totalLessons, totalExams]);

  // Main completion logic
  const completionStatus = useMemo(() => {
    const hasOnlyLiveClasses = totalLessons === 0 && totalExams === 0 && hasLiveClasses;

    let canFinish = false;
    let isApproved = false;
    let effectiveCourseGrade = courseGrade;
    let statusMessage = '';

    console.log('🎯 Completion Status Calculation:', {
      hasOnlyLiveClasses,
      isLessonOnlyCourse,
      isExamOnlyCourse,
      allLessonsCompleted,
      examRequirements: {
        canFinishCourse: examRequirements.canFinishCourse,
        averageGrade: examRequirements.averageGrade,
        reason: examRequirements.reason
      }
    });

    if (hasOnlyLiveClasses) {
      canFinish = passedLiveClassDeadline;
      isApproved = passedLiveClassDeadline;
      effectiveCourseGrade = passedLiveClassDeadline ? 100 : 0;
      statusMessage = passedLiveClassDeadline ? 'Clases en vivo completadas' : 'Esperando fecha límite de clases en vivo';
    } else if (isLessonOnlyCourse) {
      const basicRequirement = allLessonsCompleted;
      const liveClassRequirement = !hasLiveClasses || passedLiveClassDeadline;
      
      canFinish = basicRequirement && liveClassRequirement;
      isApproved = canFinish;
      effectiveCourseGrade = allLessonsCompleted ? 100 : Math.round((completedLessons.length / totalLessons) * 100);
      statusMessage = canFinish ? 'Curso completado' : 'Completa todas las lecciones';
    } else if (isExamOnlyCourse) {
      const basicRequirement = examRequirements.canFinishCourse;
      const liveClassRequirement = !hasLiveClasses || passedLiveClassDeadline;
      
      canFinish = basicRequirement && liveClassRequirement;
      isApproved = examRequirements.averageGrade >= passingGrade;
      effectiveCourseGrade = examRequirements.averageGrade;
      statusMessage = examRequirements.reason;
      
      console.log('📊 Exam-only course status:', {
        basicRequirement,
        liveClassRequirement,
        canFinish,
        isApproved,
        effectiveCourseGrade,
        statusMessage
      });
    } else {
      // Mixed course
      const basicRequirement = allLessonsCompleted && examRequirements.canFinishCourse;
      const liveClassRequirement = !hasLiveClasses || passedLiveClassDeadline;
      
      canFinish = basicRequirement && liveClassRequirement;
      isApproved = examRequirements.averageGrade >= passingGrade;
      effectiveCourseGrade = examRequirements.averageGrade;
      statusMessage = basicRequirement ? examRequirements.reason : 'Completa todas las lecciones';
    }

    const finalStatus = {
      canFinish,
      isApproved,
      effectiveCourseGrade,
      statusMessage,
      courseType: hasOnlyLiveClasses ? 'live-only' : isLessonOnlyCourse ? 'lesson-only' : isExamOnlyCourse ? 'exam-only' : 'mixed'
    };

    console.log('✅ Final completion status:', finalStatus);
    
    return finalStatus;
  }, [
    totalLessons,
    totalExams,
    hasLiveClasses,
    passedLiveClassDeadline,
    isLessonOnlyCourse,
    isExamOnlyCourse,
    allLessonsCompleted,
    examRequirements,
    passingGrade,
    courseGrade,
    completedLessons.length
  ]);

  const shouldShowButton = completionStatus.canFinish && !alreadyCompleted && currentUser;
  const shouldShowWaitingMessage = !completionStatus.canFinish && !alreadyCompleted && currentUser && hasLiveClasses && !passedLiveClassDeadline && basicContentCompleted;
  const shouldShowExamWarning = !completionStatus.canFinish && examRequirements.mustUseRemainingAttempts && currentUser && !alreadyCompleted;

  const handleOpenCompletionModal = () => {
    devLog.info('Opening completion modal and stopping timer');
    courseTimer.stopTimer();
    setShowCompletionModal(true);
  };

  if (!shouldShowButton && !shouldShowWaitingMessage && !shouldShowExamWarning) {
    return null;
  }

  const getStatusColor = () => {
    if (shouldShowExamWarning) return 'bg-orange-50 border-orange-200';
    if (completionStatus.courseType === 'live-only') return 'bg-purple-50 border-purple-200';
    if (isLessonOnlyCourse) return completionStatus.isApproved ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200';
    return completionStatus.isApproved ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  const getStatusIcon = () => {
    if (shouldShowExamWarning) return <AlertTriangle className="h-12 w-12 text-orange-500 mx-auto mb-4" />;
    if (completionStatus.courseType === 'live-only') return <Clock className="h-12 w-12 text-purple-500 mx-auto mb-4" />;
    if (isLessonOnlyCourse) return <BookCheck className="h-12 w-12 text-blue-500 mx-auto mb-4" />;
    return completionStatus.isApproved 
      ? <Trophy className="h-12 w-12 text-green-500 mx-auto mb-4" />
      : <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />;
  };

  const getStatusTitle = () => {
    if (shouldShowExamWarning) return 'Exámenes Pendientes';
    if (completionStatus.courseType === 'live-only') return '¡Clases en Vivo Completadas!';
    if (isLessonOnlyCourse) return '¡Curso Completado!';
    return completionStatus.isApproved ? '¡Curso Aprobado!' : 'Curso Reprobado';
  };

  const getStatusTitleColor = () => {
    if (shouldShowExamWarning) return 'text-orange-800';
    if (completionStatus.courseType === 'live-only') return 'text-purple-800';
    if (isLessonOnlyCourse) return 'text-blue-800';
    return completionStatus.isApproved ? 'text-green-800' : 'text-red-800';
  };

  const getStatusDescription = () => {
    if (shouldShowExamWarning) {
      return `${completionStatus.statusMessage}. Puedes mejorar tu promedio usando los intentos restantes.`;
    }
    return completionStatus.statusMessage;
  };

  const getStatusDescriptionColor = () => {
    if (shouldShowExamWarning) return 'text-orange-700';
    if (completionStatus.courseType === 'live-only') return 'text-purple-700';
    if (isLessonOnlyCourse) return 'text-blue-700';
    return completionStatus.isApproved ? 'text-green-700' : 'text-red-700';
  };

  const getButtonStyle = () => {
    if (completionStatus.courseType === 'live-only') return 'bg-purple-600 hover:bg-purple-700';
    if (isLessonOnlyCourse) return 'bg-blue-600 hover:bg-blue-700';
    return completionStatus.isApproved 
      ? 'bg-green-600 hover:bg-green-700' 
      : 'bg-red-600 hover:bg-red-700';
  };

  const getButtonText = () => {
    if (completionStatus.courseType === 'live-only') {
      return (
        <>
          <Clock className="h-5 w-5 mr-2" />
          Finalizar Clases en Vivo
        </>
      );
    } else if (isLessonOnlyCourse) {
      return (
        <>
          <BookCheck className="h-5 w-5 mr-2" />
          Finalizar Curso Completado
        </>
      );
    } else {
      return completionStatus.isApproved ? (
        <>
          <Trophy className="h-5 w-5 mr-2" />
          Finalizar Curso Aprobado
        </>
      ) : (
        <>
          <XCircle className="h-5 w-5 mr-2" />
          Finalizar Curso Reprobado
        </>
      );
    }
  };

  return (
    <>
      {/* Show exam warning when student must use remaining attempts */}
      {shouldShowExamWarning && (
        <div className={`mt-6 p-4 border rounded-lg ${getStatusColor()}`}>
          <div className="text-center">
            {getStatusIcon()}
            
            <h3 className={`text-lg font-semibold mb-2 ${getStatusTitleColor()}`}>
              {getStatusTitle()}
            </h3>
            
            <p className={`mb-2 ${getStatusDescriptionColor()}`}>
              Promedio actual: <strong>{examRequirements.averageGrade.toFixed(1)}%</strong>
            </p>
            
            <p className={`mb-4 text-sm ${getStatusDescriptionColor()}`}>
              {getStatusDescription()}
            </p>

            {/* Show remaining attempts breakdown */}
            <div className="mt-4 text-sm">
              <p className="font-medium mb-2">Intentos restantes:</p>
              <div className="space-y-1">
                {examRequirements.remainingAttempts
                  .filter(exam => exam.attempts > 0)
                  .map((exam, index) => {
                    const examData = course.modules
                      .flatMap(m => m.exams)
                      .find(e => e.id === exam.examId);
                    return (
                      <p key={exam.examId} className="text-orange-600">
                        • {examData?.title || `Examen ${index + 1}`}: {exam.attempts} intento{exam.attempts !== 1 ? 's' : ''}
                      </p>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Show waiting message for live classes */}
      {shouldShowWaitingMessage && (
        <div className="mt-6 p-4 border rounded-lg bg-orange-50 border-orange-200">
          <div className="text-center">
            <Clock className="h-12 w-12 text-orange-500 mx-auto mb-4" />
            
            <h3 className="text-lg font-semibold mb-2 text-orange-800">
              Esperando Fecha Límite de Clases en Vivo
            </h3>
            
            <p className="mb-2 text-orange-700">
              Has completado todo el contenido del curso exitosamente.
            </p>
            
            <p className="mb-4 text-sm text-orange-600">
              El botón de finalización estará disponible después de: <br />
              <strong>{formatLatestLiveClassDate(course)}</strong>
            </p>
            
            {getTimeUntilLatestLiveClass(course) && (
              <p className="text-xs text-orange-500">
                Tiempo restante: {getTimeUntilLatestLiveClass(course)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Show finish button when available */}
      {shouldShowButton && (
        <div className={`mt-6 p-4 border rounded-lg ${getStatusColor()}`}>
          <div className="text-center">
            {getStatusIcon()}
            
            <h3 className={`text-lg font-semibold mb-2 ${getStatusTitleColor()}`}>
              {getStatusTitle()}
            </h3>
            
            {!isLessonOnlyCourse && completionStatus.courseType !== 'live-only' && (
              <p className={`mb-2 ${getStatusDescriptionColor()}`}>
                Calificación final: <strong>{completionStatus.effectiveCourseGrade.toFixed(1)}%</strong>
              </p>
            )}
            
            <p className={`mb-4 text-sm ${getStatusDescriptionColor()}`}>
              {getStatusDescription()}
            </p>
            
            <Button
              onClick={handleOpenCompletionModal}
              size="lg"
              className={getButtonStyle()}
            >
              {getButtonText()}
            </Button>
          </div>
        </div>
      )}

      <CourseCompletionModal
        isOpen={showCompletionModal}
        onClose={() => setShowCompletionModal(false)}
        course={course}
        courseGrade={completionStatus.effectiveCourseGrade}
        passingGrade={passingGrade}
        completedLessons={completedLessons}
        examResults={examResults}
        userId={currentUser!.id}
        actualStudyTime={courseTimer.formattedTimeForCompletion}
      />
    </>
  );
};
