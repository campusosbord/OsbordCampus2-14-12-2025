
import { Card } from "@/components/ui/card";
import { CourseProgress } from "./CourseProgress";
import { CourseGradeProgress } from "./CourseGradeProgress";
import { CourseModuleList } from "./CourseModuleList";
import type { Module } from "@/contexts/LMSContext";

interface CourseSidebarProps {
  modules: Module[];
  currentModuleIndex: number;
  currentLessonIndex: number;
  currentLiveClassId: string | null;
  completedLessons: string[];
  completedExams?: string[];
  progressPercentage: number;
  completedCount: number;
  totalLessons: number;
  totalExams?: number;
  totalItems?: number;
  currentUserId: string;
  passingGrade: number;
  onLessonSelect: (moduleIndex: number, lessonIndex: number) => void;
  onLiveClassSelect: (liveClassId: string) => void;
  onExamStart: (examId: string) => void;
  onExamResultsView: (examId: string) => void;
  getExamResults: (studentId: string, examId: string) => any[];
  getAllExamResults: (studentId: string) => any[];
  maxExamAttempts?: number;
  isCourseCompleted?: boolean;
  courseId?: string;
}

export const CourseSidebar = ({
  modules,
  currentModuleIndex,
  currentLessonIndex,
  currentLiveClassId,
  completedLessons,
  completedExams = [],
  progressPercentage,
  completedCount,
  totalLessons,
  totalExams,
  totalItems,
  currentUserId,
  passingGrade,
  onLessonSelect,
  onLiveClassSelect,
  onExamStart,
  onExamResultsView,
  getExamResults,
  getAllExamResults,
  maxExamAttempts = 2,
  isCourseCompleted = false,
  courseId
}: CourseSidebarProps) => {
  const allExamResults = getAllExamResults(currentUserId);

  return (
    <div className="constrain-width">
      <Card className="constrain-width">
        <div className="constrain-width p-3 md:p-4 lg:p-6">
          <CourseProgress
            progressPercentage={progressPercentage}
            completedCount={completedCount}
            totalLessons={totalLessons}
            totalExams={totalExams}
            totalItems={totalItems}
            completedLessons={completedLessons.length}
            completedExams={completedExams.length}
          />
          <CourseGradeProgress
            examResults={allExamResults}
            modules={modules}
            currentUserId={currentUserId}
            passingGrade={passingGrade}
            isCourseCompleted={isCourseCompleted}
            courseId={courseId}
            completedLessons={completedLessons}
          />
          <CourseModuleList
            modules={modules}
            currentModuleIndex={currentModuleIndex}
            currentLessonIndex={currentLessonIndex}
            currentLiveClassId={currentLiveClassId}
            completedLessons={completedLessons}
            currentUserId={currentUserId}
            onLessonSelect={onLessonSelect}
            onLiveClassSelect={onLiveClassSelect}
            onExamStart={onExamStart}
            onExamResultsView={onExamResultsView}
            getExamResults={getExamResults}
            maxExamAttempts={maxExamAttempts}
            isCourseCompleted={isCourseCompleted}
          />
        </div>
      </Card>
    </div>
  );
};
