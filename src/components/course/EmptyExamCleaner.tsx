
import { Button } from "@/components/ui/button";
import { Trash2, AlertTriangle } from "lucide-react";
import { useExamCleaner } from "@/hooks/useExamCleaner";
import { useState } from "react";

interface EmptyExamCleanerProps {
  courseData: any;
  setCourseData: (data: any) => void;
}

export const EmptyExamCleaner = ({ courseData, setCourseData }: EmptyExamCleanerProps) => {
  const { cleanEmptyExams } = useExamCleaner();
  const [isCleaningInProgress, setIsCleaningInProgress] = useState(false);

  const handleCleanEmptyExams = async () => {
    setIsCleaningInProgress(true);
    try {
      const result = await cleanEmptyExams(courseData, setCourseData);
      console.log('Clean result:', result);
    } catch (error) {
      console.error('Error during cleanup:', error);
    } finally {
      setIsCleaningInProgress(false);
    }
  };

  // Contar exámenes vacíos
  let emptyExamsCount = 0;
  if (courseData && courseData.modules) {
    courseData.modules.forEach((module: any) => {
      if (module.exams) {
        module.exams.forEach((exam: any) => {
          const hasQuestions = exam.questions && exam.questions.length > 0;
          if (!hasQuestions) {
            emptyExamsCount++;
          }
        });
      }
    });
  }

  if (emptyExamsCount === 0) {
    return null;
  }

  return (
    <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-orange-700 mb-2">
            Exámenes Sin Preguntas Detectados
          </h4>
          <p className="text-sm text-orange-600 mb-3">
            Este curso tiene <strong>{emptyExamsCount} examen{emptyExamsCount > 1 ? 'es' : ''}</strong> sin preguntas, 
            lo que impide que los estudiantes completen el curso. 
          </p>
          <Button
            onClick={handleCleanEmptyExams}
            disabled={isCleaningInProgress}
            size="sm"
            variant="outline"
            className="border-orange-300 text-orange-700 hover:bg-orange-100"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {isCleaningInProgress ? 'Eliminando...' : `Eliminar ${emptyExamsCount} Examen${emptyExamsCount > 1 ? 'es' : ''} Vacío${emptyExamsCount > 1 ? 's' : ''}`}
          </Button>
        </div>
      </div>
    </div>
  );
};
