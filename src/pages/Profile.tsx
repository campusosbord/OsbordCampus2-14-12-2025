
import { useState, useEffect } from "react";
import { LMSLayout } from "@/components/LMSLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLMS } from "@/contexts/LMSContext";
import { User, Book, Users, BookUser, Trophy, CheckCircle, LogOut } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useOptimizedStats } from "@/hooks/useOptimizedStats";
import { toast } from "sonner";

const Profile = () => {
  const { currentUser, courses, assignments, getCourseCompletions } = useLMS();
  const { user, signOut } = useAuth();
  const { profile, loading } = useProfile();
  const { stats } = useOptimizedStats();
  const [loadingSignOut, setLoadingSignOut] = useState(false);

  // Combine Supabase auth user with LMS currentUser
  const combinedUser = currentUser || profile || {
    name: user?.user_metadata?.name || user?.email?.split('@')[0] || 'Usuario',
    email: user?.email || '',
    role: profile?.role || 'student',
    id: user?.id || '',
    createdAt: user?.created_at || new Date().toISOString()
  };

  const handleSignOut = async () => {
    try {
      setLoadingSignOut(true);
      await signOut();
      toast.success('Sesión cerrada correctamente');
    } catch (error) {
      toast.error('Error al cerrar sesión');
      console.error('Error signing out:', error);
    } finally {
      setLoadingSignOut(false);
    }
  };

  if (!user) {
    return (
      <LMSLayout title="Perfil">
        <div className="text-center py-12">
          <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No se pudo cargar el perfil</h3>
          <p className="text-gray-600">Por favor, inicia sesión nuevamente.</p>
        </div>
      </LMSLayout>
    );
  }

  const getRoleText = (role) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'instructor': return 'Instructor';
      case 'student': return 'Estudiante';
      default: return role;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'instructor': return 'bg-blue-100 text-blue-800';
      case 'student': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get completed courses for student
  const getCompletedCourses = () => {
    if (!currentUser || currentUser.role !== 'student') return [];
    
    const completions = getCourseCompletions();
    const userCompletions = completions.filter(completion => completion.studentId === currentUser.id);
    
    return userCompletions.map(completion => {
      const course = courses.find(c => c.id === completion.courseId);
      return {
        ...completion,
        course
      };
    }).filter(item => item.course); // Only include completions where course still exists
  };

  const completedCourses = getCompletedCourses();

  const getProfileStats = () => {
    if (!currentUser) return [];

    switch (currentUser.role) {
      case 'admin':
        return [
          {
            title: "Usuarios en el Sistema",
            value: stats.totalUsers || "Ver Dashboard",
            icon: Users,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "Cursos Totales",
            value: stats.totalCourses || courses.length,
            icon: Book,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
          {
            title: "Asignaciones Activas",
            value: stats.activeAssignments || assignments.filter(a => a.status === 'active').length,
            icon: BookUser,
            color: "text-purple-600",
            bgColor: "bg-purple-100",
          },
        ];
      
      case 'instructor':
        return [
          {
            title: "Mis Cursos",
            value: stats.instructorCourses || 0,
            icon: Book,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "Total Estudiantes",
            value: stats.instructorStudents || 0,
            icon: Users,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
          {
            title: "Cursos Publicados",
            value: stats.publishedCourses || 0,
            icon: BookUser,
            color: "text-purple-600",
            bgColor: "bg-purple-100",
          },
        ];

      case 'student':
        return [
          {
            title: "Cursos Inscritos",
            value: stats.enrolledCourses || 0,
            icon: Book,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "En Progreso",
            value: stats.inProgressCourses || 0,
            icon: BookUser,
            color: "text-orange-600",
            bgColor: "bg-orange-100",
          },
          {
            title: "Completados",
            value: stats.completedCourses || completedCourses.length,
            icon: Trophy,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
        ];

      default:
        return [];
    }
  };

  const profileStats = getProfileStats();

  const getRecentActivity = () => {
    if (!currentUser) return [];

    switch (currentUser.role) {
      case 'admin':
        return assignments.slice(0, 5).map(assignment => ({
          text: `${assignment.studentName} fue asignado a ${assignment.courseName}`,
          date: formatDate(assignment.assignedAt),
          type: 'assignment'
        }));
      
      case 'instructor':
        const instructorCourses = courses.filter(c => c.instructor === currentUser.id);
        return instructorCourses.slice(0, 5).map(course => ({
          text: `Curso "${course.title}" creado`,
          date: formatDate(course.createdAt),
          type: 'course'
        }));

      case 'student':
        const studentAssignments = assignments.filter(a => a.studentId === currentUser.id);
        return studentAssignments.slice(0, 5).map(assignment => ({
          text: `Te inscribiste en "${assignment.courseName}"`,
          date: formatDate(assignment.assignedAt),
          type: 'enrollment'
        }));

      default:
        return [];
    }
  };

  const recentActivity = getRecentActivity();

  return (
    <LMSLayout title="Mi Perfil">
      <div className="space-y-6 animate-fade-in">
        {/* Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {combinedUser.name.charAt(0)}
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{combinedUser.name}</h2>
                <p className="text-gray-600 mb-3">{combinedUser.email}</p>
                <div className="flex items-center gap-3">
                  <Badge className={getRoleColor(combinedUser.role)}>
                    {getRoleText(combinedUser.role)}
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleSignOut}
                    disabled={loadingSignOut}
                    className="flex items-center gap-1"
                  >
                    {loadingSignOut ? "Cerrando sesión..." : (
                      <>
                        <LogOut className="h-4 w-4" /> Cerrar Sesión
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Miembro desde</p>
                <p className="font-medium">{formatDate(combinedUser.createdAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        {currentUser && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {profileStats.map((stat, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                    </div>
                    <div className={`p-3 rounded-full ${stat.bgColor}`}>
                      <stat.icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          {currentUser && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Actividad Reciente</CardTitle>
              </CardHeader>
              <CardContent>
                {recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-900">{activity.text}</p>
                          <p className="text-xs text-gray-500">{activity.date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">No hay actividad reciente</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Completed Courses for Students */}
          {currentUser && currentUser.role === 'student' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Cursos Completados
                </CardTitle>
              </CardHeader>
              <CardContent>
                {completedCourses.length > 0 ? (
                  <div className="space-y-4">
                    {completedCourses.map((completion, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <Trophy className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{completion.course.title}</p>
                          <p className="text-xs text-gray-500">
                            Completado el {formatDate(completion.completedAt)}
                          </p>
                          <p className="text-xs text-green-700 font-semibold mt-1">
                            Calificación: {completion.grade}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">No has completado ningún curso aún</p>
                )}
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </LMSLayout>
  );
};

export default Profile;
