
export const useProgressCleaner = () => {
  const clearAllCourseProgress = (studentId: string, courseId: string) => {
    console.log('🧹🔧 LMS Actions: Starting complete course progress cleanup (LOCAL STORAGE ONLY):', { studentId, courseId });
    
    // Clear lesson progress
    const progressStorageKey = `completed_lessons_${studentId}_${courseId}`;
    localStorage.removeItem(progressStorageKey);
    
    // CRITICAL FIX: DO NOT clear course completion status
    // This preserves access to completed courses
    // const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    // localStorage.removeItem(completionStorageKey);
    
    // Clear course timer
    const timerStorageKey = `course_timer_${studentId}_${courseId}`;
    localStorage.removeItem(timerStorageKey);
    
    // Clear ALL exam progress for this student-course combination
    const allKeys = Object.keys(localStorage);
    const examProgressKeys = allKeys.filter(key => 
      key.startsWith(`exam_progress_${studentId}_`) && 
      key.includes(`_${courseId}_`)
    );
    
    examProgressKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    // Clear any other course-related local storage keys (but preserve completion)
    const otherCourseKeys = allKeys.filter(key => 
      (key.includes(`_${studentId}_${courseId}`) || 
       key.includes(`${studentId}_${courseId}_`)) &&
      !examProgressKeys.includes(key) &&
      key !== progressStorageKey &&
      key !== timerStorageKey &&
      !key.startsWith(`course_completion_${studentId}_${courseId}`) // PRESERVE COMPLETION
    );
    
    otherCourseKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log('✅🔧 LMS Actions: Local storage course progress cleaned (COMPLETION PRESERVED):', {
      studentId,
      courseId,
      clearedKeys: {
        progress: progressStorageKey,
        timer: timerStorageKey,
        examProgress: examProgressKeys,
        other: otherCourseKeys
      },
      preservedCompletion: `course_completion_${studentId}_${courseId}`
    });
    
    // Dispatch event to notify other components of the cleanup
    window.dispatchEvent(new CustomEvent('courseProgressCleared', { 
      detail: { studentId, courseId, clearedKeys: {
        progress: progressStorageKey,
        timer: timerStorageKey,
        examProgress: examProgressKeys,
        other: otherCourseKeys
      }} 
    }));
  };

  // SAFE: Progress cleaner that preserves completed course data
  const clearProgressButKeepCompletion = (studentId: string, courseId: string) => {
    console.log('🧹✨ LMS Actions: Safe progress cleanup - preserving completion data:', { studentId, courseId });
    
    // Check if course is completed first
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    const completionData = localStorage.getItem(completionStorageKey);
    const isCompleted = !!completionData;
    
    if (isCompleted) {
      console.log('⚠️ Course is completed - PRESERVING ALL ACCESS DATA');
      return; // Do NOT clear any progress for completed courses
    }
    
    // Only clear if course is NOT completed
    clearAllCourseProgress(studentId, courseId);
  };

  // NEW: Only for explicit reassignments (complete reset)
  const clearProgressForReassignment = (studentId: string, courseId: string) => {
    console.log('🔄 REASSIGNMENT: Clearing ALL progress including completion:', { studentId, courseId });
    
    // For reassignments, we DO want to clear everything including completion
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    localStorage.removeItem(completionStorageKey);
    
    // Clear all other progress
    clearAllCourseProgress(studentId, courseId);
    
    console.log('✅ REASSIGNMENT: Complete reset performed');
  };

  return { 
    clearAllCourseProgress, 
    clearProgressButKeepCompletion,
    clearProgressForReassignment
  };
};
