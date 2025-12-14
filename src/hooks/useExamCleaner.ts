
import { useToast } from "@/hooks/use-toast";
import { useSupabaseExams } from "./supabase/useSupabaseExams";

export const useExamCleaner = () => {
  const { toast } = useToast();
  const { deleteExam } = useSupabaseExams();

  const cleanEmptyExams = async (courseData: any, setCourseData: (data: any) => void) => {
    if (!courseData || !courseData.modules) {
      return { success: false, message: "No se encontraron datos del curso" };
    }

    let emptyExamsFound = 0;
    let emptyExamsDeleted = 0;
    const emptyExamsList: Array<{moduleTitle: string, examTitle: string}> = [];

    // Identificar exámenes vacíos
    for (const module of courseData.modules) {
      if (module.exams) {
        for (const exam of module.exams) {
          const hasQuestions = exam.questions && exam.questions.length > 0;
          if (!hasQuestions) {
            emptyExamsFound++;
            emptyExamsList.push({
              moduleTitle: module.title,
              examTitle: exam.title
            });
          }
        }
      }
    }

    if (emptyExamsFound === 0) {
      toast({
        title: "✅ Curso Limpio",
        description: "No se encontraron exámenes sin preguntas en este curso.",
      });
      return { success: true, message: "No hay exámenes vacíos" };
    }

    // Confirmar eliminación
    const confirmMessage = `Se encontraron ${emptyExamsFound} examen${emptyExamsFound > 1 ? 'es' : ''} sin preguntas:\n\n${emptyExamsList.map(exam => `• "${exam.examTitle}" en "${exam.moduleTitle}"`).join('\n')}\n\n¿Deseas eliminarlos para permitir que los estudiantes puedan completar el curso?`;
    
    if (!window.confirm(confirmMessage)) {
      return { success: false, message: "Operación cancelada" };
    }

    // Eliminar exámenes vacíos
    const updatedModules = await Promise.all(
      courseData.modules.map(async (module: any) => {
        if (!module.exams) return module;

        const validExams = [];
        
        for (const exam of module.exams) {
          const hasQuestions = exam.questions && exam.questions.length > 0;
          
          if (!hasQuestions) {
            try {
              // Eliminar de Supabase
              const result = await deleteExam(exam.id);
              if (!result.error) {
                emptyExamsDeleted++;
                console.log(`🗑️ Deleted empty exam: ${exam.title} from module: ${module.title}`);
              } else {
                console.error('Error deleting exam:', result.error);
                // Si hay error, mantener el examen
                validExams.push(exam);
              }
            } catch (error) {
              console.error('Error deleting exam:', error);
              // Si hay error, mantener el examen
              validExams.push(exam);
            }
          } else {
            // Mantener exámenes con preguntas
            validExams.push(exam);
          }
        }

        return {
          ...module,
          exams: validExams
        };
      })
    );

    // Actualizar estado local
    setCourseData({
      ...courseData,
      modules: updatedModules
    });

    if (emptyExamsDeleted > 0) {
      toast({
        title: "🧹 Limpieza Completada",
        description: `Se eliminaron ${emptyExamsDeleted} examen${emptyExamsDeleted > 1 ? 'es' : ''} sin preguntas. Los estudiantes ahora pueden completar el curso.`,
      });

      return { 
        success: true, 
        message: `${emptyExamsDeleted} exámenes vacíos eliminados`,
        deletedCount: emptyExamsDeleted
      };
    } else {
      toast({
        title: "⚠️ Error en Limpieza",
        description: "No se pudieron eliminar los exámenes vacíos. Intenta de nuevo.",
        variant: "destructive",
      });

      return { 
        success: false, 
        message: "Error al eliminar exámenes vacíos" 
      };
    }
  };

  return {
    cleanEmptyExams
  };
};
