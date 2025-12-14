
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useLMS } from "@/contexts/LMSContext";
import { useAssignments } from "@/hooks/useAssignments";
import { useUnifiedAssignments } from "@/hooks/useUnifiedAssignments";
import { useCourseVisibility } from "@/hooks/useCourseVisibility";
import { CourseStatusBadge } from "./CourseStatusBadge";
import { useActivityNotifications } from "@/hooks/useActivityNotifications";
import { useDashboardProgress } from "@/hooks/useDashboardProgress";
import { Book, User, Calendar, Clock, Trash2, EyeOff, AlertTriangle, Trophy, CheckCircle, XCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { useState } from "react";

export const CoursesSection = () => {
  const { 
    currentUser, 
    users, 
    courses, 
    assignments, 
    notifications,
    isStudentCourseCompleted, 
    setAssignments 
  } = useLMS();

  const { isAssignmentExpired, isAssignmentExpiringSoon } = useAssignments(assignments);
  const unifiedAssignments = useUnifiedAssignments();
  const { getVisibleCourses, isExpiredCourse } = useCourseVisibility();
  const dashboardProgress = useDashboardProgress(currentUser);
  
  // State for bulk selection
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [hiddenCourses, setHiddenCourses] = useState<string[]>([]);

  // Use activity notifications hook
  const {
    activityNotifications,
    hideNotification,
    hideMultipleNotifications
  } = useActivityNotifications(notifications);

  // State for notification selection
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);

  // UPDATED: Use the course visibility hook instead of local filtering
  const getRecentCourses = () => {
    const visibleCourses = getVisibleCourses();
    return visibleCourses.filter(c => !hiddenCourses.includes(c.id)).slice(0, 3);
  };

  const recentCourses = getRecentCourses();

  // ENHANCED: Get course status with Supabase progress integration
  const getCourseStatus = async (courseId: string): Promise<'not_started' | 'in_progress' | 'completed' | 'expired' | 'expiring_soon'> => {
    if (!currentUser || currentUser.role !== 'student') return 'not_started';
    
    // Check completion status from Supabase first (most reliable)
    const isCompleted = await dashboardProgress.isCourseCompleted(courseId);
    if (isCompleted) {
      return 'completed';
    }

    // Check assignment status from unified assignments (Supabase)
    const supabaseStatus = unifiedAssignments.getAssignmentStatus(courseId, currentUser.id);
    
    if (supabaseStatus === 'completed') {
      return 'completed';
    }
    
    if (supabaseStatus === 'expired') {
      return 'expired';
    }

    // Fallback to local assignment system
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === currentUser.id
    );

    if (!assignment) {
      // Check if there's any progress in Supabase
      const progress = await dashboardProgress.getCourseProgress(courseId);
      return progress && progress.progressPercentage > 0 ? 'in_progress' : 'not_started';
    }

    // Check assignment status
    if (assignment.status === 'expired') return 'expired';
    if (assignment.status === 'completed') return 'completed';

    // Check if expired using local system
    if (isAssignmentExpired(courseId, currentUser.id)) {
      return 'expired';
    }

    // Check if expiring soon (within 24 hours)
    if (isAssignmentExpiringSoon(courseId, currentUser.id, 24)) {
      return 'expiring_soon';  
    }

    return assignment.status === 'active' ? 'in_progress' : 'not_started';
  };

  // FIXED: Get days remaining for ALL assignments (including completed/expired for display)
  const getDaysRemaining = (courseId: string) => {
    if (!currentUser || currentUser.role !== 'student') return undefined;
    
    // Try unified assignments first (Supabase), then fallback to local
    const supabaseDays = unifiedAssignments.getDaysRemaining(courseId, currentUser.id);
    
    if (supabaseDays !== undefined) {
      return supabaseDays;
    }

    // Fallback to local assignment system
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === currentUser.id
    );

    if (assignment?.expiresAt) {
      const now = new Date();
      const expiry = new Date(assignment.expiresAt);
      const timeDiff = expiry.getTime() - now.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
      
      // For completed assignments, show completed
      if (assignment.status === 'completed') {
        return 0;
      }
      
      return daysDiff > 0 ? daysDiff : 0;
    }

    return undefined;
  };

  // FIXED: Get assignment date for ALL assignments (including completed/expired)
  const getAssignmentDate = (courseId: string) => {
    if (!currentUser || currentUser.role !== 'student') return null;
    
    // Try unified assignments first (Supabase), then fallback to local
    const supabaseDate = unifiedAssignments.getAssignmentDate(courseId, currentUser.id);
    
    if (supabaseDate) {
      return supabaseDate;
    }

    // Fallback to local assignment system
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === currentUser.id
    );

    return assignment?.assignedAt || null;
  };

  // Bulk selection handlers for courses
  const handleSelectCourse = (courseId: string, checked: boolean) => {
    if (checked) {
      setSelectedCourses(prev => [...prev, courseId]);
    } else {
      setSelectedCourses(prev => prev.filter(id => id !== courseId));
    }
  };

  const handleSelectAllCourses = (checked: boolean) => {
    if (checked) {
      setSelectedCourses(recentCourses.map(c => c.id));
    } else {
      setSelectedCourses([]);
    }
  };

  const handleHideSelectedCourses = () => {
    setHiddenCourses(prev => [...prev, ...selectedCourses]);
    setSelectedCourses([]);
  };

  // Notification selection handlers
  const handleSelectNotification = (notificationId: string, checked: boolean) => {
    if (checked) {
      setSelectedNotifications(prev => [...prev, notificationId]);
    } else {
      setSelectedNotifications(prev => prev.filter(id => id !== notificationId));
    }
  };

  const handleSelectAllNotifications = (checked: boolean) => {
    if (checked) {
      setSelectedNotifications(activityNotifications.map(n => n.id));
    } else {
      setSelectedNotifications([]);
    }
  };

  const handleHideSelectedNotifications = () => {
    hideMultipleNotifications(selectedNotifications);
    setSelectedNotifications([]);
  };

  if (currentUser?.role === 'admin') {
    const allNotificationsSelected = activityNotifications.length > 0 && selectedNotifications.length === activityNotifications.length;
    const someNotificationsSelected = selectedNotifications.length > 0;
    const allCoursesSelected = recentCourses.length > 0 && selectedCourses.length === recentCourses.length;
    const someCoursesSelected = selectedCourses.length > 0;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Cursos Recientes</span>
              {recentCourses.length > 0 && (
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={allCoursesSelected}
                    onCheckedChange={handleSelectAllCourses}
                  />
                  <span className="text-sm text-muted-foreground">
                    Seleccionar todo
                  </span>
                </div>
              )}
            </CardTitle>
            {someCoursesSelected && (
              <div className="flex items-center gap-2 pt-2 border-t">
                <span className="text-sm text-muted-foreground">
                  {selectedCourses.length} seleccionado{selectedCourses.length !== 1 ? 's' : ''}
                </span>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                    >
                      <EyeOff className="h-4 w-4 mr-1" />
                      Ocultar seleccionados
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Ocultar Cursos</AlertDialogTitle>
                      <AlertDialogDescription>
                        ¿Estás seguro de que quieres ocultar {selectedCourses.length} curso{selectedCourses.length !== 1 ? 's' : ''} de la vista? 
                        Puedes restaurarlos más tarde si es necesario.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleHideSelectedCourses}>
                        Ocultar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentCourses.map((course) => (
                <div key={course.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedCourses.includes(course.id)}
                      onCheckedChange={(checked) => handleSelectCourse(course.id, checked as boolean)}
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{course.title}</h4>
                      <p className="text-sm text-gray-600">{course.instructorName}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="secondary" className="text-xs">
                          {course.category}
                        </Badge>
                        <span className="text-xs text-gray-500">{course.duration}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {course.students.length} estudiantes
                    </p>
                  </div>
                </div>
              ))}
              {recentCourses.length === 0 && (
                <p className="text-gray-500 text-center py-8">No hay cursos disponibles</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Actividad Reciente</span>
              {activityNotifications.length > 0 && (
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={allNotificationsSelected}
                    onCheckedChange={handleSelectAllNotifications}
                  />
                  <span className="text-sm text-muted-foreground">
                    Seleccionar todo
                  </span>
                </div>
              )}
            </CardTitle>
            {someNotificationsSelected && (
              <div className="flex items-center gap-2 pt-2 border-t">
                <span className="text-sm text-muted-foreground">
                  {selectedNotifications.length} seleccionada{selectedNotifications.length !== 1 ? 's' : ''}
                </span>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Eliminar seleccionadas
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Eliminar Notificaciones</AlertDialogTitle>
                      <AlertDialogDescription>
                        ¿Estás seguro de que quieres eliminar {selectedNotifications.length} notificación{selectedNotifications.length !== 1 ? 'es' : ''} de la actividad reciente? 
                        Esto solo ocultará las notificaciones, no afectará las asignaciones de cursos.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleHideSelectedNotifications}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Eliminar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activityNotifications.map((notification) => (
                <div key={notification.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                  <Checkbox
                    checked={selectedNotifications.includes(notification.id)}
                    onCheckedChange={(checked) => handleSelectNotification(notification.id, checked as boolean)}
                  />
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(notification.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="text-xs">
                      Nueva asignación
                    </Badge>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Eliminar Notificación</AlertDialogTitle>
                          <AlertDialogDescription>
                            ¿Estás seguro de que quieres eliminar esta notificación de la actividad reciente? 
                            Esto solo ocultará la notificación, no afectará la asignación del curso.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => hideNotification(notification.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
              {activityNotifications.length === 0 && (
                <p className="text-gray-500 text-center py-8">No hay actividad reciente</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <Card className="hover:shadow-md transition-shadow duration-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Book className="h-5 w-5 text-blue-600" />
          {currentUser?.role === 'instructor' ? 'Mis Cursos' : 'Mis Cursos Inscritos'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentCourses.map((course) => {
            const daysRemaining = getDaysRemaining(course.id);
            const assignmentDate = getAssignmentDate(course.id);
            
            // For now, use synchronous status calculation
            const assignment = assignments.find(a => 
              a.courseId === course.id && 
              a.studentId === currentUser?.id
            );
            const status = assignment?.status === 'completed' ? 'completed' :
                          assignment?.status === 'expired' ? 'expired' :
                          assignment?.status === 'active' ? 'in_progress' : 'not_started';
            
            const isExpired = status === 'expired';
            const isCompleted = status === 'completed';
            
            return (
              <div 
                key={course.id} 
                className={`group p-4 rounded-lg border transition-all duration-200 ${
                  isExpired 
                    ? 'border-red-200 bg-red-50 shadow-sm' 
                    : isCompleted
                    ? 'border-green-200 bg-green-50 shadow-sm'
                    : 'border-gray-100 hover:border-gray-200 hover:shadow-sm bg-white'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`font-semibold transition-colors ${
                        isExpired 
                          ? 'text-red-800' 
                          : isCompleted
                          ? 'text-green-800'
                          : 'text-gray-900 group-hover:text-blue-600'
                      }`}>
                        {course.title}
                      </h4>
                      {isExpired && (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                      {isCompleted && (
                        <div className="flex items-center gap-1">
                          <Trophy className="h-4 w-4 text-green-600" />
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
                      <User className="h-4 w-4" />
                      <span>{course.instructorName}</span>
                    </div>
                  </div>
                  {currentUser?.role === 'student' && (
                    <CourseStatusBadge status={status as any} daysRemaining={daysRemaining} />
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-xs">
                      {course.category}
                    </Badge>
                  </div>
                  
                  {course.duration && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{course.duration}</span>
                    </div>
                  )}

                  {currentUser?.role === 'student' && assignmentDate && (
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>Inscrito: {formatDate(assignmentDate)}</span>
                    </div>
                  )}

                  {currentUser?.role !== 'student' && (
                    <span>{course.students.length} estudiante{course.students.length !== 1 ? 's' : ''}</span>
                  )}
                </div>

                {/* Status messages for completed and expired courses */}
                {isCompleted && (
                  <div className="mt-2 p-2 bg-green-100 border border-green-200 rounded-md">
                    <p className="text-xs text-green-700 font-medium flex items-center gap-1">
                      <Trophy className="h-3 w-3" />
                      ¡Curso completado exitosamente!
                    </p>
                  </div>
                )}

                {isExpired && (
                  <div className="mt-2 p-2 bg-red-100 border border-red-200 rounded-md">
                    <p className="text-xs text-red-700 font-medium">
                      ⚠️ Este curso ha expirado y ya no está disponible para acceso
                    </p>
                  </div>
                )}

                {/* Subtle bottom border for visual separation */}
                <div className="mt-3 pt-3 border-t border-gray-50">
                  <p className={`text-xs line-clamp-2 ${
                    isExpired ? 'text-red-400' : isCompleted ? 'text-green-400' : 'text-gray-400'
                  }`}>
                    {course.description}
                  </p>
                </div>
              </div>
            );
          })}
          
          {recentCourses.length === 0 && (
            <div className="text-center py-12">
              <Book className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No hay cursos disponibles</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
