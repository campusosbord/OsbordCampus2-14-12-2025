
import { LMSLayout } from "@/components/LMSLayout";
import { CourseSidebar } from "./CourseSidebar";
import { LessonContent } from "./LessonContent";
import { LiveClassDetails } from "./LiveClassDetails";
import { EmptyLessonState } from "./EmptyLessonState";
import { FinishCourseButton } from "./FinishCourseButton";
import { CourseStatusIndicator } from "./CourseStatusIndicator";
import { Badge } from "@/components/ui/badge";
import { Clock, BookOpen } from "lucide-react";
import type { Course, User, Lesson, LiveClass } from "@/contexts/LMSContext";
import { useSupabaseCourseCompletions } from "@/hooks/supabase/useSupabaseCourseCompletions";

interface CourseMainViewProps {
  course: Course;
  currentUser: User;
  currentLesson: Lesson | undefined;
  currentLiveClass: LiveClass | undefined;
  courseProgress: {
    completedLessons: string[];
    completedExams: string[];
    totalLessons: number;
    totalExams: number;
    completedCount: number;
    progressPercentage: number;
    totalItems: number;
  };
  courseNavigation: {
    currentModuleIndex: number;
    currentLessonIndex: number;
    currentLiveClassId: string | null;
    canGoPrevious: boolean;
    canGoNext: boolean;
    handleLessonSelect: (moduleIndex: number, lessonIndex: number) => void;
    handleLiveClassSelect: (liveClassId: string) => void;
    handlePreviousLesson: () => void;
    handleNextLesson: () => void;
  };
  onMarkLessonComplete: (lessonId: string) => void;
  onExamStart: (examId: string) => void;
  onExamResultsView: (examId: string) => void;
  getAllExamResults: (studentId: string) => any[];
  getExamResults: (studentId: string, examId: string) => any[];
  isCourseCompleted: boolean;
  courseGrade: number;
  courseTimer: {
    elapsedTime: number;
    formattedTime: string;
    formattedTimeForCompletion: string;
    resetTimer: () => void;
    stopTimer: () => void;
  };
  isExpired?: boolean;
  remainingTime?: {
    days?: number;
    hours?: number;
    minutes?: number;
    expired: boolean;
  } | null;
}

export const CourseMainView = ({
  course,
  currentUser,
  currentLesson,
  currentLiveClass,
  courseProgress,
  courseNavigation,
  onMarkLessonComplete,
  onExamStart,
  onExamResultsView,
  getAllExamResults,
  getExamResults,
  isCourseCompleted,
  courseGrade,
  courseTimer,
  isExpired = false,
  remainingTime
}: CourseMainViewProps) => {
  // Get Supabase course completions for accurate grade display
  const { getCourseGrade: getSupabaseCourseGrade, isCourseCompleted: isSupabaseCourseCompleted, loading: completionsLoading } = useSupabaseCourseCompletions();
  
  // Use Supabase data for completed courses to ensure consistency
  const actualCourseGrade = isCourseCompleted && isSupabaseCourseCompleted(currentUser.id, course.id) 
    ? getSupabaseCourseGrade(currentUser.id, course.id) || courseGrade
    : courseGrade;

  // Calculate isApproved only when data is fully loaded to prevent incorrect status
  const isApproved = isCourseCompleted && !completionsLoading 
    ? actualCourseGrade >= (course.passingGrade || 70)
    : null;

  const formatRemainingTime = () => {
    if (!remainingTime || remainingTime.expired) return null;
    
    if (remainingTime.days && remainingTime.days > 0) {
      return `${remainingTime.days}d ${remainingTime.hours || 0}h ${remainingTime.minutes || 0}m`;
    } else if (remainingTime.hours && remainingTime.hours > 0) {
      return `${remainingTime.hours}h ${remainingTime.minutes || 0}m`;
    } else if (remainingTime.minutes && remainingTime.minutes > 0) {
      return `${remainingTime.minutes}m`;
    } else {
      return 'Menos de 1m';
    }
  };

  const getRemainingTimeBadgeVariant = () => {
    if (!remainingTime || remainingTime.expired) return "outline";
    
    const isUrgent = (remainingTime.days || 0) === 0 && (remainingTime.hours || 0) < 2;
    const isWarning = (remainingTime.days || 0) === 0 && (remainingTime.hours || 0) < 24;
    
    if (isUrgent) return "destructive";
    if (isWarning) return "secondary";
    return "outline";
  };

  const shouldShowRemainingTime = remainingTime && !remainingTime.expired && !isCourseCompleted;

  return (
    <LMSLayout title={course.title}>
      <div className="constrain-width">
        {/* Course Title - Responsive */}
        <div className="mb-4 md:mb-6 mobile-center px-2">
          <div className="flex items-center justify-center gap-2 md:gap-3 mb-2 flex-wrap">
            <BookOpen className="h-5 w-5 md:h-6 md:w-6 text-blue-600 flex-shrink-0" />
            <h1 className="responsive-title break-anywhere text-center">{course.title}</h1>
          </div>
          <p className="responsive-body text-gray-600 break-anywhere text-center">{course.description}</p>
        </div>

        {/* Course Status Indicator */}
        <div className="mb-4 md:mb-6">
          <CourseStatusIndicator
            isExpired={isExpired || false}
            isCompleted={isCourseCompleted}
            isApproved={isApproved}
            courseGrade={actualCourseGrade}
            daysRemaining={null}
            remainingTime={remainingTime}
            currentUserRole={currentUser.role}
            courseInstructor={course.instructor}
            currentUserId={currentUser.id}
            isLoading={completionsLoading}
          />
        </div>

        {/* Time Counters - Responsive */}
        <div className="mb-4 md:mb-6 flex flex-wrap justify-center gap-2 md:gap-4 px-2">
          {shouldShowRemainingTime && (
            <Badge 
              variant={getRemainingTimeBadgeVariant()}
              className="gap-1 md:gap-2 text-xs py-1 md:py-2 px-2 md:px-4 break-anywhere mobile-full sm:w-auto"
            >
              <Clock className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
              <span className="hidden sm:inline text-xs md:text-sm">Tiempo restante:</span>
              <span className="sm:hidden text-xs">Restante:</span>
              <span className="text-xs md:text-sm">{formatRemainingTime()}</span>
            </Badge>
          )}

          <Badge variant="outline" className="gap-1 md:gap-2 text-xs py-1 md:py-2 px-2 md:px-4 break-anywhere mobile-full sm:w-auto">
            <Clock className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
            <span className="hidden sm:inline text-xs md:text-sm">Tiempo estudiando:</span>
            <span className="sm:hidden text-xs">Estudiando:</span>
            <span className="text-xs md:text-sm">{courseTimer.formattedTime}</span>
          </Badge>
        </div>

        {/* Main Grid Layout - Responsive */}
        <div className="constrain-width">
          {/* Mobile-first layout */}
          <div className="flex flex-col xl:grid xl:grid-cols-4 gap-4 md:gap-6">
            {/* Sidebar - Full width on mobile, sidebar on desktop */}
            <div className="xl:col-span-1 constrain-width">
              <CourseSidebar
                modules={course.modules}
                currentModuleIndex={courseNavigation.currentModuleIndex}
                currentLessonIndex={courseNavigation.currentLessonIndex}
                currentLiveClassId={courseNavigation.currentLiveClassId}
                completedLessons={courseProgress.completedLessons}
                completedExams={courseProgress.completedExams}
                progressPercentage={courseProgress.progressPercentage}
                completedCount={courseProgress.completedCount}
                totalLessons={courseProgress.totalLessons}
                totalExams={courseProgress.totalExams}
                totalItems={courseProgress.totalItems}
                currentUserId={currentUser.id}
                passingGrade={course.passingGrade || 70}
                onLessonSelect={courseNavigation.handleLessonSelect}
                onLiveClassSelect={courseNavigation.handleLiveClassSelect}
                onExamStart={onExamStart}
                onExamResultsView={onExamResultsView}
                getExamResults={getExamResults}
                getAllExamResults={getAllExamResults}
                isCourseCompleted={isCourseCompleted}
                courseId={course.id}
                maxExamAttempts={2}
              />
            </div>

            {/* Main Content */}
            <div className="xl:col-span-3 constrain-width min-w-0">
              <div className="constrain-width">
                {currentLiveClass ? (
                  <LiveClassDetails 
                    liveClass={currentLiveClass} 
                    isCourseCompleted={isCourseCompleted}
                  />
                ) : currentLesson ? (
                  <LessonContent
                    lesson={currentLesson}
                    isCompleted={courseProgress.completedLessons.includes(currentLesson.id)}
                    onMarkComplete={() => onMarkLessonComplete(currentLesson.id)}
                    onPrevious={courseNavigation.handlePreviousLesson}
                    onNext={courseNavigation.handleNextLesson}
                    canGoPrevious={courseNavigation.canGoPrevious}
                    canGoNext={courseNavigation.canGoNext}
                    isCourseCompleted={isCourseCompleted}
                  />
                ) : (
                  <EmptyLessonState />
                )}
                
                <div className="mt-4 md:mt-6">
                  <FinishCourseButton
                    courseId={course.id}
                    courseName={course.title}
                    isCompleted={isCourseCompleted}
                    courseGrade={actualCourseGrade}
                    passingGrade={course.passingGrade || 70}
                    course={course}
                    completedLessons={courseProgress.completedLessons}
                    completedExams={courseProgress.completedExams}
                    examResults={getAllExamResults(currentUser.id)}
                    courseTimer={courseTimer}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LMSLayout>
  );
};
