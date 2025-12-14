import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { CourseCompletionHeader } from "./CourseCompletionHeader";
import { CourseCompletionStats } from "./CourseCompletionStats";
import { CourseCompletionModuleSummary } from "./CourseCompletionModuleSummary";
import { CourseCompletionActions } from "./CourseCompletionActions";
import { ChevronDown, ArrowDown } from "lucide-react";
import { useState, useEffect } from "react";
import type { Course } from "@/contexts/LMSContext";

interface CourseCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course;
  courseGrade: number;
  passingGrade: number;
  completedLessons: string[];
  examResults: any[];
  userId: string;
  actualStudyTime: string;
}

export const CourseCompletionModal = ({
  isOpen,
  onClose,
  course,
  courseGrade,
  passingGrade,
  completedLessons,
  examResults,
  userId,
  actualStudyTime
}: CourseCompletionModalProps) => {
  const navigate = useNavigate();
  const { 
    isCourseCompleted, 
    createCourseCompletion,
    refetchCourseCompletions,
    markAssignmentAsCompleted 
  } = useSupabaseLMS();
  
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const [isScrolledToBottom, setIsScrolledToBottom] = useState(false);
  
  // Determine if course is lesson-only
  const totalLessons = course.modules.reduce((total, module) => total + module.lessons.length, 0);
  const totalExams = course.modules.reduce((total, module) => total + module.exams.length, 0);
  const isLessonOnlyCourse = totalExams === 0 && totalLessons > 0;
  const isExamOnlyCourse = totalLessons === 0 && totalExams > 0;
  
  // Override courseGrade for lesson-only courses to ensure it's 100% when completed
  const effectiveCourseGrade = isLessonOnlyCourse && completedLessons.length === totalLessons 
    ? 100 
    : courseGrade;
  
  // Determine approval status based on course type
  const isApproved = isLessonOnlyCourse 
    ? completedLessons.length === totalLessons
    : effectiveCourseGrade >= passingGrade;
  
  const alreadyCompleted = isCourseCompleted(userId, course.id);
  
  // Count unique completed exams, not all attempts
  const uniqueCompletedExams = course.modules.reduce((total, module) => {
    return total + module.exams.filter(exam => {
      const hasResults = examResults.some(result => 
        result.studentId === userId && result.examId === exam.id
      );
      return hasResults;
    }).length;
  }, 0);

  // Check if content is scrollable and handle scroll events
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        const modalContent = document.querySelector('[data-radix-dialog-content] .overflow-y-auto');
        if (modalContent) {
          const isScrollable = modalContent.scrollHeight > modalContent.clientHeight;
          setShowScrollIndicator(isScrollable);
          setIsScrolledToBottom(false);
          
          const handleScroll = () => {
            const scrollTop = modalContent.scrollTop;
            const scrollHeight = modalContent.scrollHeight;
            const clientHeight = modalContent.clientHeight;
            const isAtBottom = scrollTop + clientHeight >= scrollHeight - 20;
            
            setIsScrolledToBottom(isAtBottom);
          };
          
          modalContent.addEventListener('scroll', handleScroll);
          
          return () => {
            modalContent.removeEventListener('scroll', handleScroll);
          };
        }
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleFinishCourse = async () => {
    if (!alreadyCompleted) {
      console.log('🎓 Starting course completion process...');
      
      // Use Supabase to create course completion with the effective grade
      const { data, error } = await createCourseCompletion(userId, course.id, effectiveCourseGrade);
      
      if (!error) {
        console.log('✅ Course completion created successfully');
        
        // Mark the assignment as completed
        console.log('📝 Marking assignment as completed...');
        const assignmentResult = await markAssignmentAsCompleted(course.id, userId);
        
        if (assignmentResult?.success) {
          console.log('✅ Assignment marked as completed successfully');
        } else {
          console.warn('⚠️ Could not mark assignment as completed:', assignmentResult?.error || 'Unknown error');
        }
        
        // Refresh completions to update the UI
        await refetchCourseCompletions();
      } else {
        console.error('❌ Error creating course completion:', error);
      }
    } else {
      console.log('Course already completed, skipping completion process');
    }
    
    onClose();
    navigate('/courses');
  };

  const handleBackToCourses = () => {
    onClose();
    navigate('/courses');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b bg-white relative z-10">
          <DialogTitle className="text-center text-2xl font-bold">
            ¡Resultados del Curso!
          </DialogTitle>
        </DialogHeader>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 relative">
          {/* Indicador de scroll más prominente y visible */}
          {showScrollIndicator && !isScrolledToBottom && (
            <div className="sticky top-0 z-50 flex justify-center pt-2 pb-4">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-full shadow-2xl border-2 border-blue-300 animate-bounce max-w-sm">
                <div className="flex items-center justify-center gap-3 text-sm font-bold">
                  <ArrowDown className="h-6 w-6 animate-pulse" />
                  <span className="text-center">¡Desliza hacia abajo para ver toda la información!</span>
                  <ArrowDown className="h-6 w-6 animate-pulse" />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6 pt-4">
            <CourseCompletionHeader
              isApproved={isApproved}
              courseGrade={effectiveCourseGrade}
              passingGrade={passingGrade}
              courseTitle={course.title}
              courseDescription={course.description}
              isLessonOnlyCourse={isLessonOnlyCourse}
            />

            <CourseCompletionStats
              actualStudyTime={actualStudyTime}
              completedLessonsCount={completedLessons.length}
              totalLessons={totalLessons}
              completedExams={uniqueCompletedExams}
              totalExams={totalExams}
            />

            <CourseCompletionModuleSummary
              course={course}
              completedLessons={completedLessons}
              examResults={examResults}
              userId={userId}
            />

            <CourseCompletionActions
              isApproved={isApproved}
              alreadyCompleted={alreadyCompleted}
              onFinishCourse={handleFinishCourse}
              onBackToCourses={handleBackToCourses}
              isLessonOnlyCourse={isLessonOnlyCourse}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
