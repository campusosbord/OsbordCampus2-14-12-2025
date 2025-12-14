
import { Book, User, Users, BookUser, Home, Bell, Database } from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useUserRole } from "@/hooks/useUserRole";

const adminItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Cursos", url: "/courses", icon: Book },
  { title: "Usuarios", url: "/users", icon: Users },
  { title: "Asignaciones", url: "/assignments", icon: BookUser },
  { title: "Backup/Restore", url: "/backup", icon: Database },
  { title: "Perfil", url: "/profile", icon: User },
];

const instructorItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Mis Cursos", url: "/courses", icon: Book },
  { title: "Notificaciones", url: "/notifications", icon: Bell },
  { title: "Perfil", url: "/profile", icon: User },
];

const studentItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Mis Cursos", url: "/courses", icon: Book },
  { title: "Perfil", url: "/profile", icon: User },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const { role, loading, isAdmin } = useUserRole();
  
  const collapsed = state === "collapsed";

  const getItemsByRole = () => {
    switch (role) {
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

  // Show loading state while fetching role
  if (loading) {
    return (
      <Sidebar className={collapsed ? "w-14" : "w-64"} collapsible="icon">
        <SidebarContent className="bg-primary">
          <div className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                <Book className="h-5 w-5 text-primary" />
              </div>
              {!collapsed && (
                <div className="text-white">
                  <h2 className="text-lg font-bold">EduCampus</h2>
                  <p className="text-xs text-blue-100">Cargando...</p>
                </div>
              )}
            </div>
          </div>
        </SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar className={collapsed ? "w-14" : "w-64"} collapsible="icon">
      <SidebarContent className="bg-primary">
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <Book className="h-5 w-5 text-primary" />
            </div>
            {!collapsed && (
              <div className="text-white">
                <h2 className="text-lg font-bold">EduCampus</h2>
                <p className="text-xs text-blue-100">Learning Management</p>
              </div>
            )}
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className="text-blue-100">Navegación</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="text-white hover:bg-sidebar-accent">
                    <NavLink 
                      to={item.url} 
                      end
                      className={({ isActive }) => 
                        isActive ? "bg-sidebar-accent font-medium" : ""
                      }
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
