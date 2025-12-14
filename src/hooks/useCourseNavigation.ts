
import { useState } from "react";
import { Course } from "@/contexts/LMSContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { scrollToElement } from "@/utils/scrollUtils";

// Utility function for responsive scroll behavior
const handleResponsiveScroll = (isMobile: boolean) => {
  // Check if auto-scroll is globally disabled
  if (window.LMS_DISABLE_AUTO_SCROLL) {
    return;
  }
  
  if (isMobile) {
    // On mobile, scroll to the lesson content
    scrollToElement('lesson-content', 20);
  } else {
    // On desktop, scroll to top
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
};

export const useCourseNavigation = (course: Course | undefined, enableAutoScroll: boolean = true) => {
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [currentLiveClassId, setCurrentLiveClassId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const handleLessonSelect = (moduleIndex: number, lessonIndex: number) => {
    setCurrentModuleIndex(moduleIndex);
    setCurrentLessonIndex(lessonIndex);
    setCurrentLiveClassId(null); // Clear live class selection
    
    // Only scroll if auto-scroll is enabled
    if (enableAutoScroll) {
      // Scroll with responsive behavior after a small delay to ensure content is rendered
      setTimeout(() => {
        handleResponsiveScroll(isMobile);
      }, 100);
    }
  };

  const handleLiveClassSelect = (liveClassId: string) => {
    setCurrentLiveClassId(liveClassId);
    
    // Only scroll if auto-scroll is enabled
    if (enableAutoScroll) {
      // Scroll with responsive behavior for live class selection as well
      setTimeout(() => {
        handleResponsiveScroll(isMobile);
      }, 100);
    }
  };

  const handlePreviousLesson = () => {
    if (!course || !course.modules) return;
    
    // Clear live class selection when navigating lessons
    setCurrentLiveClassId(null);
    
    if (currentLessonIndex > 0) {
      setCurrentLessonIndex(currentLessonIndex - 1);
    } else if (currentModuleIndex > 0) {
      const prevModule = course.modules[currentModuleIndex - 1];
      setCurrentModuleIndex(currentModuleIndex - 1);
      setCurrentLessonIndex(Math.max(0, (prevModule.lessons?.length || 1) - 1));
    }
    
    // Only scroll if auto-scroll is enabled
    if (enableAutoScroll) {
      // Scroll with responsive behavior after navigation
      setTimeout(() => {
        handleResponsiveScroll(isMobile);
      }, 100);
    }
  };

  const handleNextLesson = () => {
    if (!course || !course.modules) return;
    
    // Clear live class selection when navigating lessons
    setCurrentLiveClassId(null);
    
    const currentModule = course.modules[currentModuleIndex];
    if (!currentModule || !currentModule.lessons) return;
    
    if (currentLessonIndex < currentModule.lessons.length - 1) {
      setCurrentLessonIndex(currentLessonIndex + 1);
    } else if (currentModuleIndex < course.modules.length - 1) {
      setCurrentModuleIndex(currentModuleIndex + 1);
      setCurrentLessonIndex(0);
    }
    
    // Only scroll if auto-scroll is enabled
    if (enableAutoScroll) {
      // Scroll with responsive behavior after navigation
      setTimeout(() => {
        handleResponsiveScroll(isMobile);
      }, 100);
    }
  };

  const currentModule = course?.modules?.[currentModuleIndex];
  const currentLesson = currentModule?.lessons?.[currentLessonIndex];
  const currentLiveClass = currentLiveClassId 
    ? course?.modules?.flatMap(m => (m.liveClasses || [])).find(lc => lc.id === currentLiveClassId)
    : null;

  const canGoPrevious = !(currentModuleIndex === 0 && currentLessonIndex === 0);
  const canGoNext = course && course.modules ? !(
    currentModuleIndex === course.modules.length - 1 &&
    currentLessonIndex === Math.max(0, (currentModule?.lessons?.length || 1) - 1)
  ) : false;

  return {
    currentModuleIndex,
    currentLessonIndex,
    currentModule,
    currentLesson,
    currentLiveClassId,
    currentLiveClass,
    canGoPrevious,
    canGoNext,
    handleLessonSelect,
    handleLiveClassSelect,
    handlePreviousLesson,
    handleNextLesson,
  };
};
