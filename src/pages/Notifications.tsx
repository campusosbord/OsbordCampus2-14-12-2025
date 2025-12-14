
import { LMSLayout } from "@/components/LMSLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { Bell, Book, User, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { NotificationPanel } from "@/components/NotificationPanel";

const NotificationsPage = () => {
  const { profile, courseCompletions } = useSupabaseLMS();
  const { toast } = useToast();

  // Solo instructores y admins pueden acceder
  if (profile?.role === 'student') {
    return (
      <LMSLayout title="Notificaciones">
        <div className="text-center py-12">
          <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Acceso Restringido</h3>
          <p className="text-gray-600">Los estudiantes no tienen acceso a las notificaciones.</p>
        </div>
      </LMSLayout>
    );
  }

  // Filtrar completaciones del instructor si es instructor, todas si es admin
  const filteredCompletions = profile?.role === 'instructor' 
    ? courseCompletions.filter(completion => completion.course?.instructor_id === profile.id)
    : courseCompletions;

  const handleMarkAsRead = (notificationId: string) => {
    // TODO: Implementar cuando se añadan notificaciones de Supabase
    toast({
      title: "Notificación marcada como leída",
      description: "La notificación ha sido marcada como leída",
    });
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Hace menos de 1 hora';
    if (diffInHours < 24) return `Hace ${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `Hace ${diffInDays} día${diffInDays > 1 ? 's' : ''}`;
  };

  return (
    <LMSLayout title="Notificaciones">
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Notificaciones</h2>
            <p className="text-gray-600">
              {profile?.role === 'instructor' 
                ? 'Cursos completados por tus estudiantes'
                : 'Todas las notificaciones del sistema'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-gray-400" />
            <span className="text-sm text-gray-600">
              {filteredCompletions.length} completaciones
            </span>
          </div>
        </div>

        {/* Notification Panel Component */}
        <NotificationPanel />

        {/* Cursos Completados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="h-5 w-5" />
              Cursos Completados Recientemente
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredCompletions.length > 0 ? (
              <div className="space-y-4">
                {filteredCompletions.slice(0, 10).map((completion) => (
                  <div
                    key={completion.id}
                    className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {completion.student?.name || 'Unknown Student'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          completó "{completion.course?.title || 'Unknown Course'}"
                        </p>
                        <p className="text-xs text-gray-500">
                          Calificación: {completion.final_grade}%
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="default" className="bg-green-600">
                        Completado
                      </Badge>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(completion.completed_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Book className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Sin completaciones</h3>
                <p className="text-gray-600">
                  Cuando los estudiantes completen tus cursos, aparecerán aquí.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </LMSLayout>
  );
};

export default NotificationsPage;
