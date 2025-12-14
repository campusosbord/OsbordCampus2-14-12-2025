import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, CheckCircle, BookOpen, Clock } from "lucide-react";
import { useSupabaseCourseCompletions } from "@/hooks/supabase/useSupabaseCourseCompletions";
import { Skeleton } from "@/components/ui/skeleton";

interface CourseGradeProgressProps {
  examResults: any[];
  modules: any[];
  currentUserId: string;
  passingGrade: number;
  isCourseCompleted?: boolean;
  courseId?: string;
  completedLessons: string[];
}

export const CourseGradeProgress = ({ 
  examResults, 
  modules, 
  currentUserId,
  passingGrade = 70,
  isCourseCompleted = false,
  courseId,
  completedLessons
}: CourseGradeProgressProps) => {
  // Add loading state to prevent flickering
  const [isLoading, setIsLoading] = useState(true);
  const [stableData, setStableData] = useState<any>(null);
  
  // Get course completion data from Supabase
  const { getCourseCompletion, getCourseGrade, loading: completionsLoading } = useSupabaseCourseCompletions();
  
  // Get completion data from Supabase if course is completed
  const supabaseCompletion = courseId ? getCourseCompletion(currentUserId, courseId) : null;
  const supabaseFinalGrade = courseId ? getCourseGrade(currentUserId, courseId) : null;

  // Stabilize data loading to prevent flickering
  useEffect(() => {
    if (isCourseCompleted && !completionsLoading && supabaseCompletion !== undefined && supabaseFinalGrade !== null) {
      // For completed courses, prioritize Supabase data immediately
      setStableData({
        completion: supabaseCompletion,
        grade: supabaseFinalGrade,
        fromSupabase: true
      });
      setIsLoading(false);
    } else if (!isCourseCompleted) {
      // For non-completed courses, use current state
      setStableData({
        completion: false,
        grade: 0,
        fromSupabase: false
      });
      setIsLoading(false);
    } else if (completionsLoading) {
      // Still loading completion data
      setIsLoading(true);
    } else {
      // No completion data found, but not loading anymore
      setIsLoading(false);
    }
  }, [isCourseCompleted, supabaseCompletion, supabaseFinalGrade, completionsLoading]);
  
  // Get all exams and lessons from the course
  const allExams = modules.flatMap(module => module.exams);
  const totalLessons = modules.reduce((total, module) => total + module.lessons.length, 0);
  
  // Determine if it's a lesson-only course or has exams
  const isLessonOnlyCourse = allExams.length === 0 && totalLessons > 0;
  
  // Get user results
  const userResults = examResults.filter(result => result.studentId === currentUserId);
  
  // ENHANCED: Memoize course data calculation with stable data to prevent flickering
  const courseData = useMemo(() => {
    // Show loading state while data is being fetched
    if (isLoading || (isCourseCompleted && completionsLoading)) {
      return { 
        value: 0, 
        completed: 0, 
        total: isLessonOnlyCourse ? totalLessons : allExams.length, 
        type: isLessonOnlyCourse ? 'lessons' : 'exams', 
        isComplete: false, 
        fromSupabase: false,
        isLoading: true
      };
    }
    
    // If course is completed and we have stable Supabase data, use that as the source of truth
    if (isCourseCompleted && stableData?.fromSupabase && stableData.grade !== null) {
      console.log('Using stable Supabase completion data:', { 
        completion: stableData.completion, 
        finalGrade: stableData.grade 
      });
      
      // For completed courses, show stable data to prevent flickering
      return {
        value: stableData.grade,
        completed: isLessonOnlyCourse ? totalLessons : allExams.length,
        total: isLessonOnlyCourse ? totalLessons : allExams.length,
        type: isLessonOnlyCourse ? 'lessons' : 'exams',
        isComplete: stableData.grade >= passingGrade,
        fromSupabase: true,
        isLoading: false
      };
    }
    
    // If no exams but has lessons, calculate lesson progress
    if (isLessonOnlyCourse) {
      const completedLessonsCount = completedLessons.length;
      const allLessonsCompleted = completedLessonsCount === totalLessons;
      const progressPercentage = totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;
      
      return {
        value: progressPercentage,
        completed: completedLessonsCount,
        total: totalLessons,
        type: 'lessons',
        isComplete: allLessonsCompleted,
        fromSupabase: false
      };
    }
    
    // FIXED: If has exams, calculate based on exam results considering ALL exams
    if (allExams.length > 0) {
      let totalScore = 0;
      let completedExams = 0;
      
      // Calculate score for each exam, including 0 for non-attempted exams
      allExams.forEach(exam => {
        const examResults = userResults.filter(result => result.examId === exam.id);
        if (examResults.length > 0) {
          const bestResult = examResults.reduce((best, current) => 
            current.percentage > best.percentage ? current : best
          );
          totalScore += bestResult.percentage;
          completedExams++;
        } else {
          // FIXED: Non-attempted exams count as 0% in the total
          totalScore += 0;
        }
      });
      
      // FIXED: Average is calculated based on ALL exams, not just completed ones
      const average = allExams.length > 0 ? Math.round(totalScore / allExams.length) : 0;
      
      console.log('🔄 FIXED Exam Progress Calculation:', {
        totalExams: allExams.length,
        completedExams,
        totalScore,
        average: `${totalScore}/${allExams.length} = ${average}%`,
        userResults: userResults.length
      });
      
      return {
        value: average,
        completed: completedExams,
        total: allExams.length,
        type: 'exams',
        isComplete: average >= passingGrade,
        fromSupabase: false
      };
    }
    
    return { value: 0, completed: 0, total: 0, type: 'none', isComplete: false, fromSupabase: false, isLoading: false };
  }, [isLessonOnlyCourse, allExams, userResults, completedLessons, totalLessons, passingGrade, isCourseCompleted, stableData, isLoading, completionsLoading]);
  
  // FIXED: Determine color based on content type and completion status
  const getStatusColor = (value: number, type: string, isCompleted: boolean, fromSupabase: boolean) => {
    // If data comes from Supabase (completed course), use completion status
    if (fromSupabase || isCompleted) {
      return courseData.isComplete ? "text-green-600" : "text-red-600";
    }
    
    if (type === 'lessons') {
      return value === 100 ? "text-green-600" : "text-blue-600";
    } else {
      // For exams, show proper status based on progress
      if (courseData.completed === courseData.total && value >= passingGrade) {
        return "text-green-600"; // All exams completed and passing
      } else if (courseData.completed === courseData.total && value < passingGrade) {
        return "text-red-600"; // All exams completed but failing
      } else {
        return "text-yellow-600"; // Some exams still pending
      }
    }
  };

  const getStatusMessage = (value: number, completed: number, total: number, type: string, isCompleted: boolean, fromSupabase: boolean) => {
    // If course is completed and we have Supabase data
    if (isCompleted && fromSupabase) {
      if (type === 'lessons') {
        return (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-3 w-3" />
            <span className="font-semibold">COMPLETADO</span>
          </div>
        );
      } else {
        if (courseData.isComplete) {
          return (
            <div className="flex items-center gap-1 text-green-600">
              <CheckCircle className="h-3 w-3" />
              <span className="font-semibold">APROBADO</span>
            </div>
          );
        } else {
          return (
            <div className="flex items-center gap-1 text-red-600">
              <CheckCircle className="h-3 w-3" />
              <span className="font-semibold">REPROBADO</span>
            </div>
          );
        }
      }
    }
    
    // Original logic for non-completed courses
    if (completed === 0) {
      return type === 'lessons' ? "Sin iniciar" : "Sin evaluar";
    }
    
    if (type === 'lessons') {
      if (value === 100) {
        return (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-3 w-3" />
            <span className="font-semibold">COMPLETADO</span>
          </div>
        );
      } else {
        return (
          <div className="flex items-center gap-1 text-blue-600">
            <Clock className="h-3 w-3" />
            <span className="font-semibold">EN PROGRESO</span>
          </div>
        );
      }
    } else {
      // FIXED: Better status messages for exams
      if (completed === total && value >= passingGrade) {
        return (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-3 w-3" />
            <span className="font-semibold">APROBADO</span>
          </div>
        );
      } else if (completed === total && value < passingGrade) {
        return (
          <div className="flex items-center gap-1 text-red-600">
            <CheckCircle className="h-3 w-3" />
            <span className="font-semibold">REPROBADO</span>
          </div>
        );
      } else {
        return (
          <div className="flex items-center gap-1 text-yellow-600">
            <Clock className="h-3 w-3" />
            <span className="font-semibold">PENDIENTE</span>
          </div>
        );
      }
    }
  };

  const getTitle = () => {
    return isLessonOnlyCourse ? "Progreso del Curso" : "Calificación del Curso";
  };

  const getIcon = () => {
    return isLessonOnlyCourse ? BookOpen : GraduationCap;
  };

  const getProgressLabel = () => {
    return courseData.type === 'lessons' 
      ? `Lecciones completadas: ${courseData.completed}/${courseData.total}`
      : `Exámenes completados: ${courseData.completed}/${courseData.total}`;
  };

  const getValueLabel = () => {
    return courseData.type === 'lessons' ? "Progreso" : "Promedio General";
  };

  const getCompletionMessage = () => {
    if (!isCourseCompleted) return null;
    
    // Use Supabase data for completed courses
    if (courseData.fromSupabase) {
      if (isLessonOnlyCourse) {
        return `¡Felicitaciones! Has completado todas las lecciones del curso`;
      } else {
        return courseData.isComplete 
          ? `¡Felicitaciones! Has aprobado el curso con ${courseData.value}%`
          : `Has reprobado el curso con ${courseData.value}%. Necesitabas ${passingGrade}%`;
      }
    }
    
    // Fallback to original logic
    if (isLessonOnlyCourse) {
      return courseData.isComplete 
        ? `¡Felicitaciones! Has completado todas las lecciones del curso`
        : `Curso en progreso: ${courseData.completed}/${courseData.total} lecciones completadas`;
    } else {
      return courseData.isComplete 
        ? `¡Felicitaciones! Has aprobado el curso con ${courseData.value}%`
        : `Has reprobado el curso con ${courseData.value}%. Necesitabas ${passingGrade}%`;
    }
  };

  const IconComponent = getIcon();

  // Show skeleton while loading to prevent flickering
  if (courseData.isLoading) {
    return (
      <CardHeader className="border-t">
        <CardTitle className="flex items-center gap-2 text-sm">
          <IconComponent className="h-4 w-4" />
          {getTitle()}
        </CardTitle>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>{getValueLabel()}</span>
            <Skeleton className="h-4 w-12" />
          </div>
          <Skeleton className="h-2 w-full" />
          <div className="flex justify-between text-xs">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </CardHeader>
    );
  }

  return (
    <CardHeader className="border-t">
      <CardTitle className="flex items-center gap-2 text-sm">
        <IconComponent className="h-4 w-4" />
        {getTitle()}
      </CardTitle>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>{getValueLabel()}</span>
          <span className={`font-bold ${getStatusColor(courseData.value, courseData.type, isCourseCompleted, courseData.fromSupabase)}`}>
            {courseData.value}%
          </span>
        </div>
        <Progress 
          value={courseData.value} 
          className="h-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{getProgressLabel()}</span>
          <span>
            {getStatusMessage(courseData.value, courseData.completed, courseData.total, courseData.type, isCourseCompleted, courseData.fromSupabase)}
          </span>
        </div>
        {!isLessonOnlyCourse && (
          <div className="text-xs text-muted-foreground">
            Nota mínima requerida: {passingGrade}%
          </div>
        )}
        
        {isCourseCompleted && !courseData.isLoading && (
          <div className={`mt-3 p-2 rounded text-center text-sm font-medium ${
            courseData.isComplete 
              ? 'bg-green-100 text-green-800' 
              : isLessonOnlyCourse 
                ? 'bg-blue-100 text-blue-800'
                : 'bg-red-100 text-red-800'
          }`}>
            {getCompletionMessage()}
          </div>
        )}
      </div>
    </CardHeader>
  );
};
