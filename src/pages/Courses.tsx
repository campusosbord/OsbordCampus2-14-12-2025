
import { useState, useEffect } from "react";
import { LMSLayout } from "@/components/LMSLayout";
import { Button } from "@/components/ui/button";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { useGlobalAssignmentExpiry } from "@/hooks/useGlobalAssignmentExpiry";
import { useCourseVisibility } from "@/hooks/useCourseVisibility";
import { Book, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { CourseCard } from "@/components/course/CourseCard";

const Courses = () => {
  const {
    profile,
    deleteCourse,
    assignments,
    refetchCourses,
    // Course completion functions
    isCourseCompleted,
    getCourseGrade,
    isCourseApproved
  } = useSupabaseLMS();

  const { toast } = useToast();
  const navigate = useNavigate();

  // Use the new course visibility hook
  const { getVisibleCourses, isExpiredCourse, getAssignmentInfo } = useCourseVisibility();
  const displayedCourses = getVisibleCourses();

  // ENHANCED: Debug logging for course visibility
  useEffect(() => {
    if (profile && displayedCourses.length >= 0) {
      console.log('🎓 Courses page debug info:', {
        currentUser: {
          id: profile.id,
          name: profile.name,
          role: profile.role
        },
        totalCourses: displayedCourses.length,
        assignments: assignments.length,
        userAssignments: assignments.filter(a => a.student_id === profile.id),
        expiredAssignments: assignments.filter(a => a.student_id === profile.id && a.status === 'expired'),
        displayedCourses: displayedCourses.map(c => ({
          id: c.id,
          title: c.title,
          instructor: c.instructor,
          isUserEnrolled: c.students.includes(profile.id),
          isUserInstructor: c.instructor === profile.id,
          hasAssignment: assignments.some(a => a.course_id === c.id && a.student_id === profile.id)
        }))
      });
    }
  }, [profile, displayedCourses, assignments]);

  // ADDED: Global assignment expiry monitoring for real-time updates
  useGlobalAssignmentExpiry({
    assignments,
    setAssignments: () => { } // No-op since we're using Supabase
  });

  const canCreateCourse = profile?.role === 'admin' || profile?.role === 'instructor';

  const handleDeleteCourse = async (courseId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este curso?')) {
      const result = await deleteCourse(courseId);
      if (!result.error) {
        toast({
          title: "Éxito",
          description: "Curso eliminado exitosamente",
        });
        refetchCourses();
      } else {
        toast({
          title: "Error",
          description: "No se pudo eliminar el curso",
          variant: "destructive",
        });
      }
    }
  };

  // ENHANCED: Get assignment info for user with better time calculation
  const getRemainingTime = (courseId: string) => {
    if (!profile) return null;

    const assignmentInfo = getAssignmentInfo(courseId);
    if (!assignmentInfo || !assignmentInfo.expires_at) return null;

    const now = new Date();
    const expiry = new Date(assignmentInfo.expires_at);
    const timeRemaining = expiry.getTime() - now.getTime();

    if (timeRemaining <= 0) return { expired: true };

    const minutes = Math.floor(timeRemaining / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return { days, hours: hours % 24, minutes: minutes % 60, expired: false };
    } else if (hours > 0) {
      return { hours, minutes: minutes % 60, expired: false };
    } else {
      return { minutes, expired: false };
    }
  };

  // Función simplificada para obtener días restantes
  const getDaysRemaining = (courseId: string) => {
    const remainingTime = getRemainingTime(courseId);
    if (!remainingTime || remainingTime.expired) return null;

    return remainingTime.days || 0;
  };

  // Función para determinar si un instructor puede editar un curso
  const canEditCourse = (course: any) => {
    if (profile?.role === 'admin') return true;
    if (profile?.role === 'instructor' && course.instructor === profile.id) return true;
    return false;
  };

  return (
    <LMSLayout title="Cursos">
      <div className="space-y-6 animate-fade-in">
        {/* Enhanced header with debugging info */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {profile?.role === 'admin' ? 'Todos los Cursos' :
                profile?.role === 'instructor' ? 'Mis Cursos' :
                  'Mis Cursos Inscritos'}
            </h2>
            <p className="text-sm text-gray-600">
              {displayedCourses.length} curso{displayedCourses.length !== 1 ? 's' : ''} disponible{displayedCourses.length !== 1 ? 's' : ''}
            </p>
            {profile?.role === 'student' && displayedCourses.length === 0 && (
              <p className="text-xs text-orange-600 mt-1">
                💡 Si no ves tus cursos asignados, contacta al administrador
              </p>
            )}
          </div>

          {canCreateCourse && (
            <Button onClick={() => navigate('/courses/create')}>
              <Plus className="h-4 w-4 mr-2" />
              Crear Curso
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedCourses.map((course) => {
            // Using real Supabase functions instead of TODO placeholders
            const isCompleted = profile ? isCourseCompleted(profile.id, course.id) : false;
            const courseGrade = profile ? getCourseGrade(profile.id, course.id) : null;
            const isApproved = profile ? isCourseApproved(profile.id, course.id, course.passingGrade || 70) : null;
            // CRITICAL FIX: Override expiration for course instructors
            const isCourseOwner = profile && course.instructor_id === profile.id;
            const rawIsExpired = isExpiredCourse(course.id);
            const isExpired = isCourseOwner ? false : rawIsExpired; // Force instructors to never be expired

            const daysRemaining = getDaysRemaining(course.id);
            const remainingTime = getRemainingTime(course.id);

            // CRITICAL DEBUGGING: Check if instructor logic is working
            const assignmentInfo = getAssignmentInfo(course.id);

            console.log('🔍 DEBUGGING Francesco issue - Course card data:', {
              courseId: course.id,
              courseName: course.title,
              userId: profile?.id,
              userRole: profile?.role,
              courseInstructorId: course.instructor_id,
              isCourseOwner,
              rawIsExpired,
              finalIsExpired: isExpired,
              assignmentInfo: assignmentInfo ? {
                id: assignmentInfo.id,
                status: assignmentInfo.status,
                expires_at: assignmentInfo.expires_at
              } : null,
              isCompleted,
              courseGrade,
              isApproved,
              remainingTime,
              passingGrade: course.passingGrade || 70
            });

            return (
              <CourseCard
                key={course.id}
                course={course}
                currentUser={profile}
                isCompleted={isCompleted}
                courseGrade={courseGrade}
                isApproved={isApproved}
                isExpired={isExpired}
                daysRemaining={daysRemaining}
                remainingTime={remainingTime}
                canEditCourse={canEditCourse(course)}
                onDeleteCourse={handleDeleteCourse}
              />
            );
          })}
        </div>

        {displayedCourses.length === 0 && (
          <div className="text-center py-12">
            <Book className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No hay cursos disponibles</h3>
            <p className="text-gray-600 mb-6">
              {profile?.role === 'student'
                ? 'Aún no tienes cursos asignados. Contacta a tu administrador.'
                : 'Comienza creando tu primer curso.'}
            </p>
            {profile?.role === 'student' && (
              <div className="bg-blue-50 p-4 rounded-lg max-w-md mx-auto">
                <p className="text-sm text-blue-800">
                  🔍 <strong>¿No ves tus cursos?</strong><br />
                  Verifica que el administrador te haya asignado cursos activos.
                </p>
              </div>
            )}
            {canCreateCourse && (
              <Button onClick={() => navigate('/courses/create')}>
                <Plus className="h-4 w-4 mr-2" />
                Crear Primer Curso
              </Button>
            )}
          </div>
        )}
      </div>
    </LMSLayout>
  );
};

export default Courses;
