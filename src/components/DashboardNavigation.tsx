
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLMS } from "@/contexts/LMSContext";
import { useNavigate, useLocation } from "react-router-dom";
import { Book, User, Users, BookUser, Home, Bell, Trophy } from "lucide-react";

const adminItems = [
  { title: "Dashboard", url: "/", icon: Home, description: "Vista general del sistema" },
  { title: "Cursos", url: "/courses", icon: Book, description: "Gestionar cursos y contenido" },
  { title: "Usuarios", url: "/users", icon: Users, description: "Administrar usuarios del sistema" },
  { title: "Asignaciones", url: "/assignments", icon: BookUser, description: "Gestionar asignaciones de cursos" },
  { title: "Cursos Finalizados", url: "/course-completions", icon: Trophy, description: "Ver todos los cursos completados" },
  { title: "Perfil", url: "/profile", icon: User, description: "Configurar tu perfil" },
];

const instructorItems = [
  { title: "Dashboard", url: "/", icon: Home, description: "Vista general de tus cursos" },
  { title: "Mis Cursos", url: "/courses", icon: Book, description: "Crear y gestionar tus cursos" },
  { title: "Cursos Finalizados", url: "/course-completions", icon: Trophy, description: "Ver cursos completados por tus estudiantes" },
  { title: "Notificaciones", url: "/notifications", icon: Bell, description: "Ver cursos completados por estudiantes" },
  { title: "Perfil", url: "/profile", icon: User, description: "Configurar tu perfil" },
];

const studentItems = [
  { title: "Dashboard", url: "/", icon: Home, description: "Tu progreso académico" },
  { title: "Mis Cursos", url: "/courses", icon: Book, description: "Cursos en los que estás inscrito" },
  { title: "Perfil", url: "/profile", icon: User, description: "Configurar tu perfil" },
];

export const DashboardNavigation = () => {
  const { currentUser } = useLMS();
  const navigate = useNavigate();
  const location = useLocation();

  const getItemsByRole = () => {
    switch (currentUser?.role) {
      case 'admin':
        return adminItems;
      case 'instructor':
        return instructorItems;
      case 'student':
        return studentItems;
      default:
        return studentItems;
    }
  };

  const items = getItemsByRole();

  return (
    <div className="space-y-6">
      {/* Navigation Buttons */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Navegación</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const isActive = location.pathname === item.url;
              
              return (
                <Button
                  key={item.title}
                  variant={isActive ? "default" : "outline"}
                  className="h-auto p-4 flex flex-col items-start gap-2 text-left group"
                  onClick={() => navigate(item.url)}
                >
                  <div className="flex items-center gap-2 w-full">
                    <item.icon className="h-5 w-5" />
                    <span className="font-medium">{item.title}</span>
                  </div>
                  <span className={`text-xs font-normal ${
                    isActive 
                      ? "text-white" 
                      : "text-muted-foreground group-hover:text-black"
                  }`}>
                    {item.description}
                  </span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
