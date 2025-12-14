
import { LMSLayout } from "@/components/LMSLayout";
import { ExamTaking } from "@/components/ExamTaking";
import { ExamResults } from "@/components/ExamResults";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Loader2, CheckCircle } from "lucide-react";
import type { Course, User } from "@/contexts/LMSContext";
import { useCallback, useMemo, useState, useEffect } from "react";
import { devLog } from "@/utils/logger";

interface CourseExamViewProps {
  course: Course;
  currentUser: User;
  takingExam: string | null;
  viewingExamResults: string | null;
  processingResults?: string | null;
  onExamComplete: (result: any) => void;
  onCancelExam: () => void;
  onReturnToCourse: () => void;
  getExamResults: (studentId: string, examId: string) => any[];
  onRetryExam?: (examId: string) => void;
}

export const CourseExamView = ({
  course,
  currentUser,
  takingExam,
  viewingExamResults,
  processingResults,
  onExamComplete,
  onCancelExam,
  onReturnToCourse,
  getExamResults,
  onRetryExam
}: CourseExamViewProps) => {
  const [examResults, setExamResults] = useState<any[]>([]);
  const [isLoadingResults, setIsLoadingResults] = useState(false);

  // Memoize exam lookup to prevent unnecessary re-calculations
  const currentExam = useMemo(() => {
    const examId = takingExam || viewingExamResults || processingResults;
    if (!examId) return null;
    
    return course.modules
      .flatMap(m => m.exams)
      .find(e => e.id === examId);
  }, [course.modules, takingExam, viewingExamResults, processingResults]);

  // Load exam results when viewing results
  useEffect(() => {
    if (viewingExamResults && currentUser) {
      setIsLoadingResults(true);
      
      // Small delay to allow database to settle
      const timer = setTimeout(() => {
        try {
          const results = getExamResults(currentUser.id, viewingExamResults);
          setExamResults(results);
          devLog.info('Exam results loaded', { 
            examId: viewingExamResults, 
            resultsCount: results.length 
          });
        } catch (error) {
          devLog.error('Error loading exam results', error);
          setExamResults([]);
        } finally {
          setIsLoadingResults(false);
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [viewingExamResults, currentUser, getExamResults]);

  // Memoize callbacks
  const handleCancelExam = useCallback(() => {
    onCancelExam();
  }, [onCancelExam]);

  const handleReturnToCourse = useCallback(() => {
    onReturnToCourse();
  }, [onReturnToCourse]);

  const handleRetryExam = useCallback((examId: string) => {
    if (onRetryExam) {
      onRetryExam(examId);
    }
  }, [onRetryExam]);

  if (takingExam && currentExam) {
    const existingResults = getExamResults(currentUser.id, takingExam);
    const attemptNumber = existingResults.length + 1;
    const maxAttempts = currentExam.maxAttempts || 2;
    
    return (
      <LMSLayout title={`Examen: ${currentExam.title}`}>
        <ExamTaking
          exam={currentExam}
          studentId={currentUser.id}
          onComplete={onExamComplete}
          onCancel={handleCancelExam}
          attemptNumber={attemptNumber}
          maxAttempts={maxAttempts}
        />
      </LMSLayout>
    );
  }

  // Show processing state
  if (processingResults) {    
    return (
      <LMSLayout title={currentExam ? `Procesando: ${currentExam.title}` : "Procesando Examen"}>
        <div className="max-w-4xl mx-auto space-y-6 px-4">
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
                  <CheckCircle className="h-6 w-6 text-green-600 absolute -bottom-1 -right-1 bg-white rounded-full" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-blue-900">
                    ¡Examen Completado!
                  </h3>
                  <p className="text-blue-700">
                    Procesando tu calificación...
                  </p>
                  <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </LMSLayout>
    );
  }

  if (viewingExamResults && currentExam) {
    if (isLoadingResults || examResults.length === 0) {
      return (
        <LMSLayout title={`Resultados: ${currentExam.title}`}>
          <div className="max-w-4xl mx-auto space-y-6 px-4">
            <Card>
              <CardContent className="p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Cargando resultados del examen...</h3>
                <p className="text-gray-600">Por favor espera mientras procesamos tus resultados.</p>
              </CardContent>
            </Card>
          </div>
        </LMSLayout>
      );
    }
    
    // Select the first result (most recent)
    const latestResult = examResults[0];
    
    if (!latestResult) {
      return (
        <LMSLayout title={`Resultados: ${currentExam.title}`}>
          <div className="max-w-4xl mx-auto space-y-6 px-4">
            <Card>
              <CardContent className="p-8 text-center">
                <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error al cargar resultados</h3>
                <p className="text-gray-600 mb-4">No se pudieron cargar los resultados del examen.</p>
                <button 
                  onClick={handleReturnToCourse}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Volver al Curso
                </button>
              </CardContent>
            </Card>
          </div>
        </LMSLayout>
      );
    }
    
    const attemptNumber = latestResult.attemptNumber || examResults.length;
    const maxAttempts = currentExam.maxAttempts || 2;
    
    devLog.success('Showing exam results', {
      examId: viewingExamResults,
      attemptNumber,
      maxAttempts,
      percentage: latestResult.percentage
    });
    
    return (
      <LMSLayout title={`Resultados: ${currentExam.title}`}>
        <ExamResults
          exam={currentExam}
          result={latestResult}
          onReturnToCourse={handleReturnToCourse}
          attemptNumber={attemptNumber}
          maxAttempts={maxAttempts}
          onRetryExam={() => handleRetryExam(viewingExamResults)}
        />
      </LMSLayout>
    );
  }

  // Handle exam not found cases
  if ((takingExam || viewingExamResults || processingResults) && !currentExam) {
    devLog.error('Exam not found');
    return (
      <LMSLayout title="Examen no encontrado">
        <div className="max-w-4xl mx-auto space-y-6 px-4">
          <Card>
            <CardContent className="p-8 text-center">
              <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Examen no encontrado</h3>
              <p className="text-gray-600 mb-4">No se pudo encontrar el examen solicitado.</p>
              <button 
                onClick={handleReturnToCourse}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Volver al Curso
              </button>
            </CardContent>
          </Card>
        </div>
      </LMSLayout>
    );
  }

  return null;
};
