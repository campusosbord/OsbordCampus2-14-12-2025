import { useState, useEffect } from "react";
import { LMSLayout } from "@/components/LMSLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useLMS } from "@/contexts/LMSContext";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { Lock, LogOut, AlertCircle, CheckCircle2, Eye, EyeOff, Settings as SettingsIcon, Power, PowerOff, Database, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useProfile } from "@/hooks/useProfile";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useMaintenanceMode } from "@/hooks/useMaintenanceMode";

const Settings = () => {
  const { user } = useAuth();
  const { setCurrentUser } = useLMS();
  const { signOut, isAuthenticated } = useSupabaseLMS();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { 
    maintenanceMode, 
    loading: maintenanceLoading, 
    toggleMaintenanceMode, 
    updateMaintenanceMode 
  } = useMaintenanceMode();
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [isUpdatingMaintenance, setIsUpdatingMaintenance] = useState(false);

  // Initialize maintenance message when data loads
  useEffect(() => {
    setMaintenanceMessage(maintenanceMode.message || "");
  }, [maintenanceMode.message]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPassword || !confirmPassword) {
      toast.error("Por favor, completa todos los campos");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Las contraseñas no coinciden");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("La nueva contraseña debe tener al menos 6 caracteres");
      return;
    }

    setIsChangingPassword(true);
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        throw error;
      }

      toast.success("Contraseña actualizada correctamente");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Error changing password:", error);
      toast.error(error.message || "Error al cambiar la contraseña");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    
    try {
      if (isAuthenticated) {
        await signOut();
      } else {
        setCurrentUser(null);
      }
      
      toast.success("Sesión cerrada correctamente");
      navigate('/auth');
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error("Error al cerrar sesión");
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleMaintenanceToggle = async () => {
    setIsUpdatingMaintenance(true);
    try {
      await toggleMaintenanceMode();
    } finally {
      setIsUpdatingMaintenance(false);
    }
  };

  const handleMaintenanceMessageUpdate = async () => {
    if (maintenanceMessage.trim() === maintenanceMode.message) {
      return;
    }

    setIsUpdatingMaintenance(true);
    try {
      await updateMaintenanceMode({ message: maintenanceMessage.trim() });
    } finally {
      setIsUpdatingMaintenance(false);
    }
  };

  // Check if user is admin
  const isAdmin = profile?.role === 'admin';

  return (
    <LMSLayout title="Configuración">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Configuración</h1>
          <p className="text-gray-600">Administra la seguridad y configuraciones de tu cuenta</p>
        </div>

        {/* Password Change Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Cambiar Contraseña
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isAuthenticated ? (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Para tu seguridad, asegúrate de usar una contraseña fuerte con al menos 6 caracteres.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="new-password">Nueva Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Ingresa tu nueva contraseña"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirmar Nueva Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirma tu nueva contraseña"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {newPassword && confirmPassword && newPassword !== confirmPassword && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Las contraseñas no coinciden
                    </AlertDescription>
                  </Alert>
                )}

                {newPassword && newPassword.length < 6 && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      La contraseña debe tener al menos 6 caracteres
                    </AlertDescription>
                  </Alert>
                )}

                <Button 
                  type="submit" 
                  disabled={
                    isChangingPassword || 
                    !newPassword || 
                    !confirmPassword || 
                    newPassword !== confirmPassword ||
                    newPassword.length < 6
                  }
                  className="w-full"
                >
                  {isChangingPassword ? "Cambiando contraseña..." : "Cambiar Contraseña"}
                </Button>
              </form>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  El cambio de contraseña solo está disponible para usuarios autenticados con Supabase.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Separator />

        {/* Backup Section - Only for Admins */}
        {isAdmin && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Backup y Restauración
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Gestiona copias de seguridad de todos los datos del sistema. Solo disponible para administradores.
                    </AlertDescription>
                  </Alert>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      Administración de Backup
                    </h4>
                    <p className="text-sm text-gray-600 mb-4">
                      Exporta e importa datos del sistema completo incluyendo usuarios, cursos, asignaciones y progreso.
                    </p>
                    
                    <Button 
                      onClick={() => navigate('/backup')}
                      className="flex items-center gap-2"
                    >
                      <Database className="h-4 w-4" />
                      Ir a Backup
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Separator />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="h-5 w-5" />
                  Modo de Mantenimiento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Cuando el modo de mantenimiento esté activo, todos los usuarios (excepto administradores) 
                      serán redirigidos a una página de mantenimiento.
                    </AlertDescription>
                  </Alert>

                  {/* Toggle Switch */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="space-y-1">
                      <h4 className="font-medium text-gray-900 flex items-center gap-2">
                        {maintenanceMode.enabled ? (
                          <PowerOff className="h-4 w-4 text-red-500" />
                        ) : (
                          <Power className="h-4 w-4 text-green-500" />
                        )}
                        Estado del Modo de Mantenimiento
                      </h4>
                      <p className="text-sm text-gray-600">
                        {maintenanceMode.enabled 
                          ? 'Actualmente ACTIVO - Los usuarios ven la página de mantenimiento' 
                          : 'Actualmente INACTIVO - Los usuarios pueden acceder normalmente'
                        }
                      </p>
                    </div>
                    <Switch
                      checked={maintenanceMode.enabled}
                      onCheckedChange={handleMaintenanceToggle}
                      disabled={maintenanceLoading || isUpdatingMaintenance}
                    />
                  </div>

                  {/* Message Configuration */}
                  <div className="space-y-2">
                    <Label htmlFor="maintenance-message">Mensaje de Mantenimiento</Label>
                    <Textarea
                      id="maintenance-message"
                      value={maintenanceMessage}
                      onChange={(e) => setMaintenanceMessage(e.target.value)}
                      placeholder="Mensaje que se mostrará a los usuarios durante el mantenimiento"
                      className="min-h-[100px]"
                      disabled={maintenanceLoading || isUpdatingMaintenance}
                    />
                    {maintenanceMessage.trim() !== maintenanceMode.message && (
                      <Button
                        onClick={handleMaintenanceMessageUpdate}
                        disabled={isUpdatingMaintenance || !maintenanceMessage.trim()}
                        size="sm"
                        variant="outline"
                      >
                        {isUpdatingMaintenance ? "Actualizando..." : "Actualizar Mensaje"}
                      </Button>
                    )}
                  </div>

                  {/* Current Status */}
                  <div className="p-3 border rounded-lg bg-background">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="font-medium">Estado:</span>
                        <span className={`font-semibold ${
                          maintenanceMode.enabled ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {maintenanceMode.enabled ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Los cambios se aplican inmediatamente a todos los usuarios.
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Separator />
          </>
        )}

        {/* Sign Out Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogOut className="h-5 w-5" />
              Cerrar Sesión
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Terminar Sesión Actual</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Esto cerrará tu sesión en este dispositivo. Deberás volver a iniciar sesión para acceder a tu cuenta.
                </p>
                
                <Button 
                  variant="destructive" 
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className="flex items-center gap-2"
                  size="lg"
                >
                  <LogOut className="h-4 w-4" />
                  {isSigningOut ? "Cerrando sesión..." : "Cerrar Sesión"}
                </Button>
              </div>

              {user && (
                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Sesión actual:</strong> {user.email}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account Info */}
        <Card>
          <CardHeader>
            <CardTitle>Información de la Cuenta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium text-gray-600">Email:</span>
                <span className="text-sm text-gray-900">{user?.email || 'No disponible'}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium text-gray-600">Tipo de autenticación:</span>
                <span className="text-sm text-gray-900">
                  {isAuthenticated ? 'Data Base' : 'Demo'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium text-gray-600">Cuenta creada:</span>
                <span className="text-sm text-gray-900">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'No disponible'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </LMSLayout>
  );
};

export default Settings;