import { useLMS } from "@/contexts/LMSContext";
import { useToast } from "@/hooks/use-toast";
import { useCourseProgress } from "@/hooks/useCourseProgress";
import { useCourseNavigation } from "@/hooks/useCourseNavigation";
import { useCourseExams } from "@/hooks/useCourseExams";
import { useSupabaseExamResults } from "@/hooks/supabase/useSupabaseExamResults";
import { useCallback, useMemo, useRef } from "react";
import { devLog } from "@/utils/logger";
import type { Course, User } from "@/contexts/LMSContext";

export const useCourseViewerLogic = (course: Course | undefined, enableAutoScroll: boolean = true) => {
  const { currentUser, addExamResult } = useLMS();
  const { toast } = useToast();
  const { getAllExamResults: getAllSupabaseExamResults } = useSupabaseExamResults();
  
  // Pass completion state to useCourseProgress for optimization
  const courseProgress = useCourseProgress(course, currentUser);
  // Pass the enableAutoScroll parameter to useCourseNavigation
  const courseNavigation = useCourseNavigation(course, enableAutoScroll);
  // FIXED: Pass modules as third parameter
  const courseExams = useCourseExams(currentUser, () => [], course?.modules || []);
  
  const gradeCalculationCache = useRef<{ 
    courseId?: string; 
    userId?: string;
    grade: number; 
    timestamp: number 
  }>({
    grade: 0,
    timestamp: 0
  });

  const markLessonComplete = useCallback(async (lessonId: string) => {
    try {
      const wasCompleted = await courseProgress.markLessonComplete(lessonId);
      
      if (wasCompleted) {
        toast({
          title: "¡Lección completada!",
          description: "El progreso se ha guardado correctamente",
          duration: 3000,
        });
        
        gradeCalculationCache.current = { grade: 0, timestamp: 0 };
        return true;
      } else {
        if (courseProgress.error) {
          toast({
            title: "Error al guardar progreso",
            description: courseProgress.error,
            variant: "destructive",
            duration: 5000,
          });
        }
        return false;
      }
    } catch (error) {
      devLog.error('Error in markLessonComplete:', error);
      toast({
        title: "Error inesperado",
        description: "No se pudo guardar el progreso de la lección.",
        variant: "destructive",
        duration: 5000,
      });
      return false;
    }
  }, [courseProgress.markLessonComplete, courseProgress.error, toast]);

  const handleExamComplete = useCallback(async (result: any) => {
    if (!course) return;
    
    try {
      const localResult = {
        ...result,
        courseId: course.id,
      };
      addExamResult(localResult);
      
      const completedResult = await courseExams.handleExamComplete(result, course);
      
      devLog.debug('Refreshing exam progress after completion');
      await courseProgress.refreshExamProgress();
      
      gradeCalculationCache.current = { grade: 0, timestamp: 0 };
      
      toast({
        title: "¡Examen completado y guardado!",
        description: `Has obtenido ${result.percentage}% de calificación`,
      });
      
      return completedResult;
    } catch (error) {
      devLog.error('Error handling exam complete:', error);
      toast({
        title: "Error",
        description: "Error al procesar el resultado del examen",
        variant: "destructive",
      });
    }
  }, [course, addExamResult, courseExams.handleExamComplete, courseProgress.refreshExamProgress, toast]);

  const handleExamStart = useCallback(async (examId: string) => {
    if (!course) return;
    
    try {
      const exam = course.modules?.flatMap(m => (m.exams || [])).find(e => e.id === examId);
      const startResult = await courseExams.handleExamStart(examId, exam);
      
      if (!startResult.success) {
        toast({
          title: startResult.message && startResult.message.includes("perfectamente") ? "¡Examen completado perfectamente!" : "Límite de intentos alcanzado",
          description: startResult.message,
          variant: startResult.message && startResult.message.includes("perfectamente") ? "default" : "destructive"
        });
      }
    } catch (error) {
      devLog.error('Error starting exam:', error);
      toast({
        title: "Error",
        description: "Error al iniciar el examen",
        variant: "destructive",
      });
    }
  }, [course, courseExams.handleExamStart, toast]);

  const calculateCourseGrade = useCallback(async () => {
    if (!course || !currentUser || !course.modules) {
      return 0;
    }
    
    const now = Date.now();
    const cacheKey = `${course.id}_${currentUser.id}`;
    
    if (gradeCalculationCache.current.courseId === cacheKey && 
        now - gradeCalculationCache.current.timestamp < 60000) {
      return gradeCalculationCache.current.grade;
    }
    
    try {
      const allExams = course.modules.flatMap(module => (module.exams || []));
      const totalLessons = course.modules.reduce((total, module) => total + (module.lessons?.length || 0), 0);
      
      if (allExams.length === 0 && totalLessons > 0) {
        const completedLessonsCount = courseProgress.completedLessons.length;
        const allLessonsCompleted = completedLessonsCount === totalLessons;
        const grade = allLessonsCompleted ? 100 : Math.round((completedLessonsCount / totalLessons) * 100);
        
        gradeCalculationCache.current = {
          courseId: cacheKey,
          userId: currentUser.id,
          grade,
          timestamp: now
        };
        
        return grade;
      }
      
      if (allExams.length > 0) {
        const { data: supabaseResults } = await getAllSupabaseExamResults(currentUser.id);
        const userResults = supabaseResults || [];
        
        let totalScore = 0;
        let completedExams = 0;
        
        allExams.forEach(exam => {
          const examResults = userResults.filter(result => result.examId === exam.id);
          if (examResults.length > 0) {
            const bestResult = examResults.reduce((best, current) => 
              current.percentage > best.percentage ? current : best
            );
            totalScore += bestResult.percentage;
            completedExams++;
          }
        });
        
        const grade = completedExams > 0 ? Math.round(totalScore / completedExams) : 0;
        
        gradeCalculationCache.current = {
          courseId: cacheKey,
          userId: currentUser.id,
          grade,
          timestamp: now
        };
        
        return grade;
      }
      
      return 0;
    } catch (error) {
      devLog.error('Error calculating course grade:', error);
      return 0;
    }
  }, [course, currentUser, courseProgress.completedLessons, getAllSupabaseExamResults]);

  const getExamResults = useCallback(async (studentId: string, examId?: string) => {
    try {
      const { data: supabaseResults } = await getAllSupabaseExamResults(studentId);
      const results = supabaseResults || [];
      
      if (examId) {
        return results.filter(result => result.examId === examId);
      }
      
      return results;
    } catch (error) {
      devLog.error('Error getting exam results:', error);
      return [];
    }
  }, [getAllSupabaseExamResults]);

  return {
    currentUser,
    courseProgress,
    courseNavigation,
    courseExams,
    markLessonComplete,
    handleExamComplete,
    handleExamStart,
    calculateCourseGrade,
    getExamResults
  };
};
