
export const useProgressCleaner = () => {
  // ENHANCED: Complete local storage cleanup for reassignments
  const clearProgressForReassignment = (studentId: string, courseId: string) => {
    console.log('🧹 Clearing ALL progress for REASSIGNMENT (complete reset):', { studentId, courseId });
    
    // For reassignments, we need to clear everything locally to allow starting from scratch
    clearAllLocalStorageForCourse(studentId, courseId);
  };

  // ENHANCED: Selective cleanup for cancellations (preserves completion records locally)
  const clearProgressForCancellation = (studentId: string, courseId: string) => {
    console.log('🧹 Clearing progress for CANCELLATION (preserving local completions):', { studentId, courseId });
    
    // Clear active progress but preserve completion records
    const progressStorageKey = `completed_lessons_${studentId}_${courseId}`;
    localStorage.removeItem(progressStorageKey);
    
    // Clear timer but preserve completion
    const timerStorageKey = `course_timer_${studentId}_${courseId}`;
    localStorage.removeItem(timerStorageKey);
    
    // Clear exam progress
    const allKeys = Object.keys(localStorage);
    const examProgressKeys = allKeys.filter(key => {
      return key.includes(`exam_progress_${studentId}_`) && key.includes(`_${courseId}`);
    });
    
    examProgressKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    // NOTE: We deliberately DON'T remove course_completion_${studentId}_${courseId}
    // This preserves the local completion record for historical reference
    
    console.log('✅ Progress cleared for cancellation (local completion preserved):', {
      studentId,
      courseId,
      clearedKeys: { progress: progressStorageKey, timer: timerStorageKey, examProgress: examProgressKeys },
      preservedCompletion: `course_completion_${studentId}_${courseId}`
    });
    
    window.dispatchEvent(new CustomEvent('courseProgressCleared', { 
      detail: { studentId, courseId, type: 'cancellation', preservedCompletion: true } 
    }));
  };

  // HELPER: Complete local storage cleanup
  const clearAllLocalStorageForCourse = (studentId: string, courseId: string) => {
    console.log('🧹 Executing complete local storage cleanup:', { studentId, courseId });
    
    // Clear lesson progress
    const progressStorageKey = `completed_lessons_${studentId}_${courseId}`;
    localStorage.removeItem(progressStorageKey);
    
    // Clear course completion (for reassignments)
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    localStorage.removeItem(completionStorageKey);
    
    // Clear course timer
    const timerStorageKey = `course_timer_${studentId}_${courseId}`;
    localStorage.removeItem(timerStorageKey);
    
    // Clear ALL exam progress keys
    const allKeys = Object.keys(localStorage);
    const examProgressKeys = allKeys.filter(key => {
      return key.includes(`exam_progress_${studentId}_`) && key.includes(`_${courseId}`);
    });
    
    const specificExamKeys = allKeys.filter(key => 
      key.startsWith(`exam_progress_${studentId}_`) && 
      key.includes(`_${courseId}_`)
    );
    
    const allExamKeys = [...new Set([...examProgressKeys, ...specificExamKeys])];
    
    allExamKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    // Clear any other course-related keys
    const otherCourseKeys = allKeys.filter(key => 
      (key.includes(`_${studentId}_${courseId}`) || key.includes(`${studentId}_${courseId}_`)) &&
      !allExamKeys.includes(key) &&
      key !== progressStorageKey &&
      key !== completionStorageKey &&
      key !== timerStorageKey
    );
    
    otherCourseKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log('✅ Complete local storage cleanup finished:', {
      studentId,
      courseId,
      clearedKeys: {
        progress: progressStorageKey,
        completion: completionStorageKey,
        timer: timerStorageKey,
        examProgress: allExamKeys,
        other: otherCourseKeys
      }
    });
    
    window.dispatchEvent(new CustomEvent('courseProgressCleared', { 
      detail: { studentId, courseId, type: 'reassignment', completeClear: true } 
    }));
  };

  // LEGACY: Maintain original function for backward compatibility
  const clearAllCourseProgress = (studentId: string, courseId: string) => {
    console.log('⚠️ Using legacy clearAllCourseProgress - recommend using specific functions');
    clearAllLocalStorageForCourse(studentId, courseId);
  };

  // CRITICAL FIX: Selective function that preserves completions for accessibility
  const clearProgressButKeepCompletion = (studentId: string, courseId: string) => {
    console.log('🔄 SAFE MODE: Checking completion status before clearing progress:', { studentId, courseId });
    
    // Check if course is completed in localStorage (fastest check)
    const completionKey = `course_completion_${studentId}_${courseId}`;
    const completionData = localStorage.getItem(completionKey);
    
    if (completionData) {
      console.log('⚠️ Course is COMPLETED - preserving ALL progress to maintain access');
      try {
        const completion = JSON.parse(completionData);
        console.log('✅ Completion data preserved:', { grade: completion.grade, completedAt: completion.completedAt });
      } catch (e) {
        console.log('✅ Completion marker preserved');
      }
      return; // Do NOT clear any progress for completed courses
    }
    
    // Only clear if course is NOT completed
    console.log('ℹ️ Course not completed - proceeding with progress cleanup');
    clearProgressForCancellation(studentId, courseId);
  };

  return { 
    clearAllCourseProgress, 
    clearProgressButKeepCompletion,
    clearProgressForReassignment,  // NEW: For complete resets
    clearProgressForCancellation   // NEW: For preserving completions
  };
};
