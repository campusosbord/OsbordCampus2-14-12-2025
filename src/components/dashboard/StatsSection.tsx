
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useOptimizedStats } from "@/hooks/useOptimizedStats";
import { useProfile } from "@/hooks/useProfile";
import { Book, Users, BookUser, User } from "lucide-react";

export const StatsSection = () => {
  const { profile: currentUser } = useProfile();
  const { stats, isCached } = useOptimizedStats();

  // Debug log removed to prevent console spam on re-renders

  const getStats = () => {
    switch (currentUser?.role) {
      case 'admin':
        return [
          {
            title: "Total Usuarios",
            value: stats.totalUsers,
            icon: Users,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "Total Cursos",
            value: stats.totalCourses,
            icon: Book,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
          {
            title: "Asignaciones Activas",
            value: stats.activeAssignments,
            icon: BookUser,
            color: "text-purple-600",
            bgColor: "bg-purple-100",
          },
          {
            title: "Instructores",
            value: stats.totalInstructors,
            icon: User,
            color: "text-orange-600",
            bgColor: "bg-orange-100",
          },
        ];

      case 'instructor':
        return [
          {
            title: "Mis Cursos",
            value: stats.instructorCourses,
            icon: Book,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "Total Estudiantes",
            value: stats.instructorStudents,
            icon: Users,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
          {
            title: "Cursos Publicados",
            value: stats.publishedCourses,
            icon: BookUser,
            color: "text-purple-600",
            bgColor: "bg-purple-100",
          },
        ];

      case 'student':
        return [
          {
            title: "Cursos Inscritos",
            value: stats.enrolledCourses,
            icon: Book,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
          },
          {
            title: "En Progreso",
            value: stats.inProgressCourses,
            icon: BookUser,
            color: "text-orange-600",
            bgColor: "bg-orange-100",
          },
          {
            title: "Completados",
            value: stats.completedCourses,
            icon: User,
            color: "text-green-600",
            bgColor: "bg-green-100",
          },
        ];

      default:
        return [];
    }
  };

  const statCards = getStats();

  // Show cached data immediately while loading fresh data
  if (stats.loading && !isCached) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Estadísticas</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-16" />
                  </div>
                  <Skeleton className="w-12 h-12 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Estadísticas</h2>
        {isCached && (
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            Datos en caché
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className={`hover:shadow-lg transition-all duration-200 ${stats.loading ? 'opacity-80' : ''}`}>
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
    </div>
  );
};
