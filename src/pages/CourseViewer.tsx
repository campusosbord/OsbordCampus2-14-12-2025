import { useParams } from "react-router-dom";
import { LMSLayout } from "@/components/LMSLayout";
import { CourseExamView } from "@/components/course/CourseExamView";
import { CourseMainView } from "@/components/course/CourseMainView";
import { CourseExpiredDialog } from "@/components/course/CourseExpiredDialog";
import { useLMS } from "@/contexts/LMSContext";
import { useCourseViewerLogic } from "@/hooks/useCourseViewerLogic";
import { useCourseTimer } from "@/hooks/useCourseTimer";
import { useAssignmentTimer } from "@/hooks/useAssignmentTimer";
import { useGlobalAssignmentExpiry } from "@/hooks/useGlobalAssignmentExpiry";
import { useOptimizedReadMode } from "@/hooks/useOptimizedReadMode";
import { useSupabaseExamResults } from "@/hooks/supabase/useSupabaseExamResults";
import { useSupabaseCourseCompletions } from "@/hooks/supabase/useSupabaseCourseCompletions";
import { useProgressRestoration } from "@/hooks/useProgressRestoration";
import { shouldBlockCourseAccess } from "@/utils/courseAccessUtils";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { devLog } from "@/utils/logger";
import { InstructorAccessBadge } from "@/components/course/InstructorAccessBadge";

const CourseViewer = () => {
  const { id } = useParams();
  const {
    courses,
    isStudentCourseCompleted,
    assignments,
    setAssignments,
    isAssignmentExpired
  } = useLMS();

  const course = courses.find(c => c.id === id);
  const logic = useCourseViewerLogic(course);

  const { getAllExamResults: getAllSupabaseExamResults } = useSupabaseExamResults();
  const { isCourseCompleted: isSupabaseCourseCompleted, getCourseGrade: getSupabaseCourseGrade } = useSupabaseCourseCompletions();

  const { syncProgressOnCourseEntry } = useProgressRestoration();

  // OPTIMIZED: Simplified state management with stable references
  const [isCourseCompleted, setIsCourseCompleted] = useState(false);
  const [courseGrade, setCourseGrade] = useState(0);
  const [allExamResults, setAllExamResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // STABLE: Prevent multiple simultaneous loads
  const loadingRef = useRef(false);
  const lastLoadRef = useRef<number>(0);
  const stableUserId = useRef(logic.currentUser?.id);
  const stableCourseId = useRef(id);
  const debugLoggedRef = useRef(false);

  // REDUCED LOGGING: Only log once per session
  if (!debugLoggedRef.current && id && logic.currentUser?.id) {
    devLog.debug('CourseViewer initialized', {
      courseId: id,
      courseName: course?.title,
      userId: logic.currentUser.id.substring(0, 8) + '...'
    });
    debugLoggedRef.current = true;
  }

  // STABLE: Update refs without causing re-renders
  useEffect(() => {
    stableUserId.current = logic.currentUser?.id;
    stableCourseId.current = id;
  }, [logic.currentUser?.id, id]);

  const assignmentTimer = useAssignmentTimer(id || '', logic.currentUser?.id || '');

  // STABLE: Memoized assignment to prevent recalculations
  const userAssignment = useMemo(() =>
    assignments.find(a =>
      a.courseId === id &&
      a.studentId === logic.currentUser?.id &&
      (a.status === 'active' || a.status === 'expired')
    ), [assignments, id, logic.currentUser?.id]
  );

  // OPTIMIZED: Assignment expiry check with stable references
  const assignmentExpired = useMemo(() => {
    if (!logic.currentUser || !id) return false;

    const isExpiredByTimer = assignmentTimer.isExpired;
    const isExpiredByStatus = userAssignment && userAssignment.status === 'expired';
    const isExpiredByLMS = isAssignmentExpired(id, logic.currentUser.id);

    return isExpiredByTimer || isExpiredByStatus || isExpiredByLMS;
  }, [logic.currentUser, id, assignmentTimer.isExpired, userAssignment, isAssignmentExpired]);

  // NEW: Check if current user is admin
  const isCurrentUserAdmin = useMemo(() => {
    return logic.currentUser?.role === 'admin';
  }, [logic.currentUser?.role]);

  // CRITICAL: Enhanced instructor check with multiple fallbacks
  const isCurrentUserInstructor = useMemo(() => {
    if (!course || !logic.currentUser) return false;

    // PRIMARY CHECK: Local course instructor field
    const isLocalInstructor = course.instructor === logic.currentUser.id;

    // FALLBACK CHECK: Instructor role with course creation check
    const isInstructorRole = logic.currentUser.role === 'instructor';

    console.log('🔍 Enhanced instructor verification:', {
      courseId: course.id,
      courseName: course.title,
      userId: logic.currentUser.id,
      userRole: logic.currentUser.role,
      courseInstructor: course.instructor,
      isLocalInstructor,
      isInstructorRole,
      finalResult: isLocalInstructor || (isInstructorRole && course.instructor === logic.currentUser.id)
    });

    return isLocalInstructor;
  }, [course, logic.currentUser]);

  // OPTIMIZED: Read mode with stable configuration
  const { readModeState } = useOptimizedReadMode({
    isCourseCompleted,
    courseGrade,
    assignmentExpired,
    userId: logic.currentUser?.id,
    courseId: id
  });

  // OPTIMIZED: Global assignment expiry with much longer intervals
  useGlobalAssignmentExpiry({
    assignments,
    setAssignments,
    shouldReducePolling: readModeState.shouldReducePolling
  });

  // ENHANCED: Access check with instructor safety override
  const shouldBlockAccess = useMemo(() => {
    if (!logic.currentUser || !id) return false;

    // PRIORITY 0: Admins NEVER blocked
    if (isCurrentUserAdmin) {
      console.log('✅ ADMIN ACCESS - bypassing all restrictions');
      return false;
    }

    // PRIORITY 1: Course instructors NEVER blocked 
    if (isCurrentUserInstructor) {
      console.log('✅ INSTRUCTOR ACCESS - course owner bypassing all restrictions');
      return false;
    }

    const hasActiveAssignment = userAssignment && userAssignment.status === 'active';
    const isExpired = assignmentExpired;

    const accessState = {
      isExpired,
      isCompleted: isCourseCompleted,
      hasActiveAssignment: !!hasActiveAssignment,
      completionGrade: courseGrade,
      passingGrade: course?.passingGrade || 70,
      isAdmin: isCurrentUserAdmin,
      isInstructor: isCurrentUserInstructor
    };

    console.log('🔍 CourseViewer access decision for STUDENT:', {
      courseId: id,
      courseName: course?.title,
      userId: logic.currentUser?.id,
      userRole: logic.currentUser?.role,
      courseInstructor: course?.instructor,
      isCurrentUserInstructor,
      isCurrentUserAdmin,
      accessState,
      shouldBlock: shouldBlockCourseAccess(accessState)
    });

    return shouldBlockCourseAccess(accessState);
  }, [logic.currentUser, id, userAssignment, assignmentExpired, isCourseCompleted, courseGrade, course?.passingGrade, isCurrentUserAdmin, isCurrentUserInstructor]);

  // OPTIMIZED: Course data loading with enhanced debouncing and silent operations
  const loadCourseData = useCallback(async () => {
    const userId = stableUserId.current;
    const courseId = stableCourseId.current;

    if (!userId || !courseId || loadingRef.current) {
      setIsLoading(false);
      return;
    }

    // ENHANCED DEBOUNCING: 2 minutes instead of 10 seconds to prevent flicker
    const now = Date.now();
    if (now - lastLoadRef.current < 120000) {
      return;
    }

    try {
      loadingRef.current = true;
      lastLoadRef.current = now;
      setIsLoading(true);
      setError(null);

      // SILENT PROGRESS RESTORATION: Non-blocking
      Promise.resolve().then(() => {
        syncProgressOnCourseEntry(userId, courseId);
      });

      // OPTIMIZED: Check completion status efficiently
      const contextCompleted = isStudentCourseCompleted(userId, courseId);
      const supabaseCompleted = isSupabaseCourseCompleted(userId, courseId);
      const isCompleted = contextCompleted || supabaseCompleted;

      setIsCourseCompleted(isCompleted);

      // OPTIMIZED: Get grade efficiently
      let grade = 0;
      if (supabaseCompleted) {
        const supabaseGrade = getSupabaseCourseGrade(userId, courseId);
        grade = supabaseGrade !== null ? supabaseGrade : 0;
      } else {
        grade = await logic.calculateCourseGrade();
      }
      setCourseGrade(grade);

      // SILENT EXAM RESULTS: Load in background
      Promise.resolve().then(async () => {
        try {
          const { data: supabaseResults } = await getAllSupabaseExamResults(userId);
          const examResults = supabaseResults || [];
          setAllExamResults(examResults);
        } catch (error) {
          console.error('Silent exam results loading error:', error);
        }
      });

    } catch (error) {
      devLog.error('Error loading course data', error);
      setError('Error cargando datos del curso');
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  }, [isStudentCourseCompleted, isSupabaseCourseCompleted, getSupabaseCourseGrade, logic.calculateCourseGrade, getAllSupabaseExamResults, syncProgressOnCourseEntry]);

  // OPTIMIZED: Silent exam results refresh
  const refreshExamResults = useCallback(async () => {
    const userId = stableUserId.current;
    const courseId = stableCourseId.current;
    if (!userId || !courseId) return;

    // SILENT OPERATION: Non-blocking background refresh
    Promise.resolve().then(async () => {
      try {
        const { data: supabaseResults } = await getAllSupabaseExamResults(userId);
        const examResults = supabaseResults || [];
        setAllExamResults(examResults);

        const supabaseCompleted = isSupabaseCourseCompleted(userId, courseId);
        if (supabaseCompleted) {
          const supabaseGrade = getSupabaseCourseGrade(userId, courseId);
          const grade = supabaseGrade !== null ? supabaseGrade : 0;
          setCourseGrade(grade);
          setIsCourseCompleted(true);
        } else {
          const grade = await logic.calculateCourseGrade();
          setCourseGrade(grade);
        }
      } catch (error) {
        console.error('Silent exam refresh error:', error);
      }
    });
  }, [getAllSupabaseExamResults, isSupabaseCourseCompleted, getSupabaseCourseGrade, logic.calculateCourseGrade]);

  // OPTIMIZED: Silent exam completion handling
  const handleExamCompleteWithRefresh = useCallback(async (result: any) => {
    const completedResult = await logic.handleExamComplete(result);

    // SILENT REFRESH: Non-blocking background operation
    Promise.resolve().then(() => {
      refreshExamResults();
    });

    return completedResult;
  }, [logic.handleExamComplete, refreshExamResults]);

  // OPTIMIZED: Load data only once on mount or when key dependencies change
  useEffect(() => {
    if (logic.currentUser?.id && id) {
      loadCourseData();
    }
  }, [logic.currentUser?.id, id]); // STABLE: Minimal dependencies

  // OPTIMIZED: Timer with better performance
  const shouldRunTimer = !!logic.currentUser && !assignmentExpired;
  const timer = useCourseTimer(
    id || '',
    logic.currentUser?.id || '',
    shouldRunTimer,
    readModeState.shouldReducePolling
  );

  // STABLE: Cached helper functions
  const getExamResultsSync = useCallback((studentId: string, examId: string) => {
    return allExamResults.filter(result =>
      result.studentId === studentId && result.examId === examId
    );
  }, [allExamResults]);

  const getAllExamResultsSync = useCallback((studentId: string) => {
    return allExamResults.filter(result => result.studentId === studentId);
  }, [allExamResults]);

  // Loading and error states
  if (isLoading) {
    return (
      <LMSLayout title="Cargando curso...">
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-gray-600">Cargando curso...</p>
          </div>
        </div>
      </LMSLayout>
    );
  }

  if (error) {
    return (
      <LMSLayout title="Error">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error al cargar el curso</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadCourseData}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Reintentar
          </button>
        </div>
      </LMSLayout>
    );
  }

  if (!course) {
    return (
      <LMSLayout title="Curso no encontrado">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Curso no encontrado</h3>
        </div>
      </LMSLayout>
    );
  }

  if (!logic.currentUser) {
    return (
      <LMSLayout title="Usuario no encontrado">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Usuario no encontrado</h3>
        </div>
      </LMSLayout>
    );
  }

  // ENHANCED: Block access only for students with expired assignments
  if (shouldBlockAccess) {
    // SAFETY CHECK: This should NEVER trigger for admins or instructors
    if (isCurrentUserAdmin || isCurrentUserInstructor) {
      console.error('❌ CRITICAL ERROR: Admin/Instructor being blocked - this should never happen!', {
        courseId: id,
        courseName: course.title,
        userId: logic.currentUser.id,
        isAdmin: isCurrentUserAdmin,
        isInstructor: isCurrentUserInstructor,
        userRole: logic.currentUser.role,
        courseInstructor: course.instructor
      });

      // EMERGENCY OVERRIDE: Force access for admins/instructors
      devLog.error('Emergency override activated for admin/instructor access');
    } else {
      // Only block regular students with expired assignments
      const completionMessage = "El tiempo asignado para completar este curso ha expirado. Ya no puedes acceder al contenido del curso.";

      return (
        <LMSLayout title={`${course.title} - Acceso Expirado`}>
          <div className="max-w-2xl mx-auto">
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-8 text-center">
                <AlertTriangle className="h-16 w-16 text-red-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-red-800 mb-2">Acceso al Curso Expirado</h2>
                <h3 className="text-lg font-medium text-red-700 mb-4">{course.title}</h3>
                <p className="text-red-700 mb-6">{completionMessage}</p>
                <p className="text-sm text-red-600">
                  Si necesitas acceso nuevamente, contacta con tu instructor o administrador.
                </p>
              </CardContent>
            </Card>
          </div>
        </LMSLayout>
      );
    }
  }

  const examView = (
    <>
      <CourseExamView
        course={course}
        currentUser={logic.currentUser}
        takingExam={logic.courseExams.takingExam}
        viewingExamResults={logic.courseExams.viewingExamResults}
        processingResults={logic.courseExams.processingResults}
        onExamComplete={handleExamCompleteWithRefresh}
        onCancelExam={() => logic.courseExams.setTakingExam(null)}
        onReturnToCourse={() => logic.courseExams.setViewingExamResults(null)}
        getExamResults={getExamResultsSync}
        onRetryExam={logic.courseExams.handleRetryExam}
      />

      {/* Enhanced: Don't show expiry dialog to admins or instructors */}
      {!isCurrentUserAdmin && !isCurrentUserInstructor && (
        <CourseExpiredDialog
          isOpen={assignmentTimer.hasExpiredDuringSession}
          courseName={course.title}
          onClose={assignmentTimer.resetExpiredFlag}
        />
      )}
    </>
  );

  if (logic.courseExams.takingExam || logic.courseExams.viewingExamResults || logic.courseExams.processingResults) {
    return examView;
  }

  return (
    <>
      {/* Enhanced: Show access status for privileged users */}
      {(isCurrentUserAdmin || isCurrentUserInstructor) && (
        <div className="bg-gradient-to-r from-emerald-50 to-blue-50 border-b border-emerald-100 px-6 py-3">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
              <InstructorAccessBadge
                isInstructor={isCurrentUserInstructor}
                isAdmin={isCurrentUserAdmin}
                courseName={course.title}
              />
              <span className="text-sm text-gray-600">
                {isCurrentUserAdmin
                  ? "Tienes acceso completo como administrador"
                  : "Tienes acceso completo como instructor de este curso"
                }
              </span>
            </div>
          </div>
        </div>
      )}

      <CourseMainView
        course={course}
        currentUser={logic.currentUser}
        currentLesson={logic.courseNavigation.currentLesson}
        currentLiveClass={logic.courseNavigation.currentLiveClass}
        courseProgress={logic.courseProgress}
        courseNavigation={logic.courseNavigation}
        onMarkLessonComplete={logic.markLessonComplete}
        onExamStart={logic.handleExamStart}
        onExamResultsView={logic.courseExams.setViewingExamResults}
        getAllExamResults={getAllExamResultsSync}
        getExamResults={getExamResultsSync}
        isCourseCompleted={isCourseCompleted}
        courseGrade={courseGrade}
        courseTimer={timer}
        isExpired={assignmentExpired && !isCurrentUserAdmin && !isCurrentUserInstructor} // Admins and instructors are never "expired"
        remainingTime={assignmentTimer.remainingTime}
      />

      {/* Enhanced: Don't show expiry dialog to admins or instructors */}
      {!isCurrentUserAdmin && !isCurrentUserInstructor && (
        <CourseExpiredDialog
          isOpen={assignmentTimer.hasExpiredDuringSession}
          courseName={course.title}
          onClose={assignmentTimer.resetExpiredFlag}
        />
      )}
    </>
  );
};

export default CourseViewer;
