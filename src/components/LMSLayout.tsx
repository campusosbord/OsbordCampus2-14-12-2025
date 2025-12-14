
import { useLMS } from "@/contexts/LMSContext";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { ChevronDown, User, Home, LogIn, UserCircle, Settings, Bell, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface LMSLayoutProps {
  children: React.ReactNode;
  title: string;
}

export const LMSLayout = ({ children, title }: LMSLayoutProps) => {
  const { currentUser, users, setCurrentUser } = useLMS();
  const { signOut, isAuthenticated } = useSupabaseLMS();
  const navigate = useNavigate();

  const loginAsUser = (userEmail: string) => {
    const user = users.find(u => u.email === userEmail);
    if (user) {
      setCurrentUser(user);
    }
  };

  const handleSignOut = async () => {
    if (isAuthenticated) {
      // Use Supabase sign out if authenticated
      await signOut();
    } else {
      // Use local sign out for demo mode
      setCurrentUser(null);
    }
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-gray-50 constrain-width">
      <header className="h-14 md:h-16 bg-white border-b border-gray-200 flex items-center px-3 md:px-6 justify-between shadow-sm safe-area-padding">
        <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
          {/* Logo - Always visible */}
          <div className="flex items-center gap-2 md:gap-3 min-w-0">
            <img 
              src="/Instituto_Osbord.png" 
              alt="Instituto Osbord Logo" 
              className="w-14 h-14 md:w-14 md:h-14 object-contain flex-shrink-0"
            />
            <div className="hidden sm:block min-w-0">
              <h1 className="text-base md:text-xl font-bold text-gray-900 truncate">Instituto Osbord</h1>
              <p className="text-xs text-gray-500 truncate">Learning Management</p>
            </div>
          </div>
          
          {/* Desktop Navigation - Hidden on mobile/tablet */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-4 min-w-0">
            <Separator orientation="vertical" className="h-6 md:h-8" />
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => navigate('/')}
              className="gap-2 text-xs md:text-sm px-2 md:px-3"
            >
              <Home className="h-3 w-3 md:h-4 md:w-4" />
              <span className="hidden xl:inline">Dashboard</span>
            </Button>

            {/* Desktop Quick Login Buttons - Only show if not authenticated with Supabase */}
            {!isAuthenticated && (
              <div className="hidden xl:flex items-center gap-2 min-w-0">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => loginAsUser('ana.lopez@estudiante.edu')}
                  className="gap-1 text-xs px-2"
                >
                  <LogIn className="h-3 w-3" />
                  Ana
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => loginAsUser('juan.martinez@lms.edu')}
                  className="gap-1 text-xs px-2"
                >
                  <LogIn className="h-3 w-3" />
                  Prof.
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => loginAsUser('admin@lms.edu')}
                  className="gap-1 text-xs px-2"
                >
                  <LogIn className="h-3 w-3" />
                  Admin
                </Button>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1 md:gap-3 flex-shrink-0">
          {/* Mobile/Tablet Dashboard Button - Visible only on mobile/tablet */}
          <Button 
            variant="ghost" 
            size="default" 
            onClick={() => navigate('/')}
            className="lg:hidden hover:bg-gray-100"
          >
            <Home className="h-10 w-10" />
          </Button>
          
          {/* User Menu Dropdown - Always visible but responsive */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-1 md:gap-2 h-9 md:h-12 px-1 md:px-3 hover:bg-gray-100 min-w-0">
                <div className="hidden md:block text-right min-w-0 max-w-32 lg:max-w-none">
                  <p className="text-xs md:text-sm font-medium text-gray-900 truncate">{currentUser?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{currentUser?.email}</p>
                </div>
                <div className="w-7 h-7 md:w-9 md:h-9 bg-primary rounded-full flex items-center justify-center text-white font-medium text-xs md:text-sm flex-shrink-0">
                  {currentUser?.name?.charAt(0)}
                </div>
                <ChevronDown className="h-3 w-3 md:h-4 md:w-4 text-gray-500 hidden md:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-white z-50" sideOffset={8}>
              <div className="flex items-center gap-3 p-3 border-b">
                <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center text-white font-medium flex-shrink-0">
                  {currentUser?.name?.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{currentUser?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{currentUser?.email}</p>
                </div>
              </div>
              
              <DropdownMenuItem onClick={() => navigate('/profile')} className="gap-2 py-2 md:py-3">
                <UserCircle className="h-4 w-4" />
                Mi Perfil
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => navigate('/courses')} className="gap-2 py-2 md:py-3">
                <User className="h-4 w-4" />
                Mis Cursos
              </DropdownMenuItem>
              
              {currentUser?.role !== 'student' && (
                <DropdownMenuItem onClick={() => navigate('/notifications')} className="gap-2 py-2 md:py-3">
                  <Bell className="h-4 w-4" />
                  Notificaciones
                </DropdownMenuItem>
              )}
              
              <DropdownMenuSeparator />
              
              <DropdownMenuItem onClick={() => navigate('/settings')} className="gap-2 py-2 md:py-3">
                <Settings className="h-4 w-4" />
                Configuración
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <DropdownMenuItem 
                onClick={handleSignOut} 
                className="gap-2 py-2 md:py-3 text-red-600 focus:text-red-600"
              >
                <LogOut className="h-4 w-4" />
                Cerrar Sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        </div>
      </header>
      <main className="p-3 md:p-4 lg:p-6 constrain-width">
        {children}
      </main>
    </div>
  );
};
