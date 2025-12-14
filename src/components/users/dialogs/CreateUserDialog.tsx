
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { UserRole } from "@/contexts/LMSContext";
import { useState } from "react";

interface CreateUserDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  newUser: { 
    name: string; 
    email: string; 
    role: UserRole; 
    enrolledCourses: string[];
    password?: string;
  };
  setNewUser: (user: any) => void;
  onCreateUser: () => void;
}

export const CreateUserDialog = ({
  isOpen,
  setIsOpen,
  newUser,
  setNewUser,
  onCreateUser
}: CreateUserDialogProps) => {
  const [showPassword, setShowPassword] = useState(false);

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewUser({...newUser, password});
  };

  const validatePassword = (password: string) => {
    if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres";
    if (!/(?=.*[a-z])/.test(password)) return "Debe contener al menos una letra minúscula";
    if (!/(?=.*[A-Z])/.test(password)) return "Debe contener al menos una letra mayúscula";
    if (!/(?=.*\d)/.test(password)) return "Debe contener al menos un número";
    return null;
  };

  const passwordError = newUser.password ? validatePassword(newUser.password) : null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Usuario</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Nombre Completo *</Label>
            <Input
              id="name"
              value={newUser.name}
              onChange={(e) => setNewUser({...newUser, name: e.target.value})}
              placeholder="Nombre completo"
            />
          </div>
          
          <div>
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({...newUser, email: e.target.value})}
              placeholder="usuario@email.com"
            />
          </div>

          <div>
            <Label htmlFor="role">Rol</Label>
            <Select 
              value={newUser.role} 
              onValueChange={(value: UserRole) => setNewUser({...newUser, role: value})}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="student">Estudiante</SelectItem>
                <SelectItem value="instructor">Instructor</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Contraseña</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={generateRandomPassword}
                className="h-auto p-1 text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Generar
              </Button>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={newUser.password || ''}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                placeholder="Contraseña opcional"
                className={passwordError ? "border-red-500" : ""}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            {passwordError && (
              <p className="text-xs text-red-500 mt-1">{passwordError}</p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              Opcional. Si no se proporciona, el usuario deberá establecer una contraseña al iniciar sesión.
            </p>
          </div>
          
          <Button 
            onClick={onCreateUser} 
            className="w-full"
            disabled={!!passwordError}
          >
            Crear Usuario
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
