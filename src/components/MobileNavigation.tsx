
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { 
  Menu, 
  Home, 
  LogIn, 
  User, 
  UserCircle, 
  Bell, 
  Settings, 
  LogOut
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLMS } from "@/contexts/LMSContext";

export const MobileNavigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { currentUser, users, setCurrentUser } = useLMS();
  const navigate = useNavigate();

  const loginAsUser = (userEmail: string) => {
    const user = users.find(u => u.email === userEmail);
    if (user) {
      setCurrentUser(user);
      setIsOpen(false);
    }
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="lg:hidden p-1 md:p-2">
          <Menu className="h-4 w-4 md:h-5 md:w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80 bg-white safe-area-padding">
        <div className="flex flex-col gap-3 md:gap-4 py-4 constrain-width">
          {/* Logo */}
          <div className="flex items-center gap-3 px-2">
            <img 
              src="/Instituto_Osbord.png" 
              alt="Instituto Osbord Logo" 
              className="w-8 h-8 object-contain flex-shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-gray-900 break-anywhere">Instituto Osbord</h1>
              <p className="text-xs text-gray-500 break-anywhere">Learning Management</p>
            </div>
          </div>

          <Separator />

          {/* Dashboard */}
          <Button 
            variant="ghost" 
            className="mobile-nav-item justify-start"
            onClick={() => handleNavigation('/')}
          >
            <Home className="h-5 w-5 flex-shrink-0" />
            <span className="break-anywhere">Dashboard</span>
          </Button>

          <Separator />

          {/* User Menu */}
          <div className="px-2 constrain-width">
            <p className="text-sm font-medium text-gray-700 mb-2 md:mb-3 break-anywhere">Mi Cuenta:</p>
            <div className="space-y-1">
              <Button 
                variant="ghost" 
                className="w-full justify-start gap-2 p-2 md:p-3 h-auto text-sm"
                onClick={() => handleNavigation('/profile')}
              >
                <UserCircle className="h-4 w-4 flex-shrink-0" />
                <span className="break-anywhere">Mi Perfil</span>
              </Button>
              
              <Button 
                variant="ghost" 
                className="w-full justify-start gap-2 p-2 md:p-3 h-auto text-sm"
                onClick={() => handleNavigation('/courses')}
              >
                <User className="h-4 w-4 flex-shrink-0" />
                <span className="break-anywhere">Mis Cursos</span>
              </Button>
              
              {currentUser?.role !== 'student' && (
                <Button 
                  variant="ghost" 
                  className="w-full justify-start gap-2 p-2 md:p-3 h-auto text-sm"
                  onClick={() => handleNavigation('/notifications')}
                >
                  <Bell className="h-4 w-4 flex-shrink-0" />
                  <span className="break-anywhere">Notificaciones</span>
                </Button>
              )}
              
              <Button 
                variant="ghost" 
                className="w-full justify-start gap-2 p-2 md:p-3 h-auto text-sm"
                onClick={() => handleNavigation('/settings')}
              >
                <Settings className="h-4 w-4 flex-shrink-0" />
                <span className="break-anywhere">Configuración</span>
              </Button>
            </div>
          </div>

          <Separator />

          <Button 
            variant="ghost" 
            className="mobile-nav-item justify-start text-red-600 hover:text-red-600 hover:bg-red-50"
            onClick={() => {
              setCurrentUser(null);
              setIsOpen(false);
            }}
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            <span className="break-anywhere">Cerrar Sesión</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
