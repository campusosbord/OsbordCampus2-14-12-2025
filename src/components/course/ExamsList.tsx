import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, AlertTriangle } from "lucide-react";
import { ExamEditorOptimized } from "../exam/ExamEditorOptimized";
import { useSupabaseExams } from "@/hooks/supabase/useSupabaseExams";
import { useSupabaseExamQuestions } from "@/hooks/supabase/useSupabaseExamQuestions";
import { scrollToElement } from "@/utils/scrollUtils";
import type { Course, Module, ExamQuestion } from "@/contexts/LMSContext";

interface ExamsListProps {
  module: Module;
  courseData: Course;
  setCourseData: (data: Course) => void;
  editingExam: string | null;
  setEditingExam: (id: string | null) => void;
}

export const ExamsList = ({
  module,
  courseData,
  setCourseData,
  editingExam,
  setEditingExam
}: ExamsListProps) => {
  const { updateExam, deleteExam } = useSupabaseExams();
  const { createQuestion, updateQuestion, deleteQuestion } = useSupabaseExamQuestions();

  const updateExamData = async (moduleId: string, examId: string, updates: any) => {
    console.log('Updating exam in Supabase:', examId, updates);
    
    // Prepare updates for Supabase format
    const supabaseUpdates: any = {};
    if (updates.title !== undefined) supabaseUpdates.title = updates.title;
    if (updates.description !== undefined) supabaseUpdates.description = updates.description;
    if (updates.duration !== undefined) supabaseUpdates.duration = updates.duration;
    if (updates.maxAttempts !== undefined) supabaseUpdates.max_attempts = updates.maxAttempts;

    // Update in Supabase
    const result = await updateExam(examId, supabaseUpdates);
    if (result.error) {
      console.error('Error updating exam in Supabase:', result.error);
      return;
    }

    // Update local state immediately for better UX
    setCourseData({
      ...courseData,
      modules: courseData.modules.map(mod =>
        mod.id === moduleId 
          ? {
              ...mod,
              exams: mod.exams.map(exam =>
                exam.id === examId ? { ...exam, ...updates } : exam
              )
            }
          : mod
      )
    });
  };

  const deleteExamData = async (moduleId: string, examId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este examen?')) {
      console.log('Deleting exam from Supabase:', examId);
      
      // Delete from Supabase
      const result = await deleteExam(examId);
      if (result.error) {
        console.error('Error deleting exam from Supabase:', result.error);
        return;
      }

      // Update local state
      setCourseData({
        ...courseData,
        modules: courseData.modules.map(mod =>
          mod.id === moduleId 
            ? {
                ...mod,
                exams: mod.exams.filter(exam => exam.id !== examId)
              }
            : mod
        )
      });
    }
  };

  const addQuestion = async (moduleId: string, examId: string) => {
    const exam = courseData.modules.find(m => m.id === moduleId)?.exams.find(e => e.id === examId);
    if (!exam) return;

    const orderIndex = exam.questions.length;
    
    const newQuestionData = {
      exam_id: examId,
      question: 'Nueva pregunta',
      type: 'multiple_choice' as const,
      options: ['', '', '', ''],
      correct_answer: '',
      points: 10,
      order_index: orderIndex,
    };

    console.log('Creating question in Supabase:', newQuestionData);
    
    // Create in Supabase
    const result = await createQuestion(newQuestionData);
    if (result.error) {
      console.error('Error creating question in Supabase:', result.error);
      return;
    }

    // Update local state with the new question
    const newQuestion: ExamQuestion = {
      id: result.data.id,
      question: result.data.question,
      type: result.data.type,
      options: result.data.options,
      correctAnswer: result.data.correct_answer,
      points: result.data.points,
      order: result.data.order_index, // Map order_index to order
    };

    setCourseData({
      ...courseData,
      modules: courseData.modules.map(mod =>
        mod.id === moduleId 
          ? {
              ...mod,
              exams: mod.exams.map(exam =>
                exam.id === examId 
                  ? { ...exam, questions: [...exam.questions, newQuestion] }
                  : exam
              )
            }
          : mod
      )
    });
  };

  const updateQuestionData = async (moduleId: string, examId: string, questionId: string, updates: Partial<ExamQuestion>) => {
    console.log('Updating question in Supabase:', questionId, updates);
    
    // Prepare updates for Supabase format
    const supabaseUpdates: any = {};
    if (updates.question !== undefined) supabaseUpdates.question = updates.question;
    if (updates.type !== undefined) supabaseUpdates.type = updates.type;
    if (updates.options !== undefined) supabaseUpdates.options = updates.options;
    if (updates.correctAnswer !== undefined) supabaseUpdates.correct_answer = updates.correctAnswer;
    if (updates.points !== undefined) supabaseUpdates.points = updates.points;

    // Update in Supabase
    const result = await updateQuestion(questionId, supabaseUpdates);
    if (result.error) {
      console.error('Error updating question in Supabase:', result.error);
      return;
    }

    // Update local state immediately for better UX
    setCourseData({
      ...courseData,
      modules: courseData.modules.map(mod =>
        mod.id === moduleId 
          ? {
              ...mod,
              exams: mod.exams.map(exam =>
                exam.id === examId 
                  ? {
                      ...exam,
                      questions: exam.questions.map(question =>
                        question.id === questionId ? { ...question, ...updates } : question
                      )
                    }
                  : exam
              )
            }
          : mod
      )
    });
  };

  const deleteQuestionData = async (moduleId: string, examId: string, questionId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta pregunta?')) {
      console.log('Deleting question from Supabase:', questionId);
      
      // Delete from Supabase
      const result = await deleteQuestion(questionId);
      if (result.error) {
        console.error('Error deleting question from Supabase:', result.error);
        return;
      }

      // Update local state
      setCourseData({
        ...courseData,
        modules: courseData.modules.map(mod =>
          mod.id === moduleId 
            ? {
                ...mod,
                exams: mod.exams.map(exam =>
                  exam.id === examId 
                    ? {
                        ...exam,
                        questions: exam.questions.filter(question => question.id !== questionId)
                      }
                    : exam
                )
              }
            : mod
        )
      });
    }
  };

  // New function to handle opening exam for editing with automatic scroll
  const handleEditExam = (examId: string) => {
    setEditingExam(examId);
    // Add automatic scroll to the exam when opening for editing
    scrollToElement(`exam-${examId}`, 80);
  };

  if (module.exams.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm text-gray-700">Exámenes</h4>
      {module.exams.map((exam) => {
        const hasQuestions = exam.questions && exam.questions.length > 0;
        
        return (
          <Card key={exam.id} id={`exam-${exam.id}`} className={`p-4 transition-all duration-200 ${!hasQuestions ? 'border-orange-200 bg-orange-50' : ''}`}>
            {editingExam === exam.id ? (
              <ExamEditorOptimized
                exam={exam}
                onUpdate={(updates) => updateExamData(module.id, exam.id, updates)}
                onSave={() => {
                  setEditingExam(null);
                  scrollToElement(`exam-${exam.id}`);
                }}
                onCancel={() => setEditingExam(null)}
                onDelete={() => {
                  deleteExamData(module.id, exam.id);
                  setEditingExam(null);
                }}
                onAddQuestion={() => addQuestion(module.id, exam.id)}
                onUpdateQuestion={(questionId, updates) => 
                  updateQuestionData(module.id, exam.id, questionId, updates)
                }
                onDeleteQuestion={(questionId) => 
                  deleteQuestionData(module.id, exam.id, questionId)
                }
              />
            ) : (
              <div className="space-y-2">
                {/* Mobile-first layout: Stack elements vertically on small screens */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="shrink-0">Examen</Badge>
                    <span className="font-medium text-sm">{exam.title}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-gray-500 sm:ml-auto">
                    <span className="shrink-0">{exam.duration}</span>
                    <span className="shrink-0">
                      {exam.questions.length} pregunta{exam.questions.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* Warning message and action button row */}
                <div className="flex items-center justify-between gap-2">
                  {!hasQuestions && (
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-orange-500 shrink-0" />
                      <Badge variant="outline" className="text-xs sm:text-xs text-orange-700 border-orange-300 bg-orange-100 shrink-0">
                        Sin preguntas
                      </Badge>
                    </div>
                  )}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditExam(exam.id)}
                    className="ml-auto shrink-0"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
};
