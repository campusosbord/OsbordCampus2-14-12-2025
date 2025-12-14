
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mail, RefreshCw, CheckCircle, AlertTriangle, Search } from 'lucide-react';
import { useSupabaseAssignments } from '@/hooks/supabase/useSupabaseAssignments';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

export const EmailReconciliationPanel: React.FC = () => {
  const { 
    reconnectAssignmentsByEmail, 
    validateEmailConsistency, 
    findStudentByEmail,
    loading 
  } = useSupabaseAssignments();
  const { toast } = useToast();
  
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResult, setSearchResult] = useState<{ found: boolean; uuid?: string } | null>(null);

  const handleReconnect = async () => {
    setIsReconnecting(true);
    try {
      await reconnectAssignmentsByEmail();
    } finally {
      setIsReconnecting(false);
    }
  };

  const handleValidate = async () => {
    setIsValidating(true);
    try {
      await validateEmailConsistency();
    } finally {
      setIsValidating(false);
    }
  };

  const handleSearchStudent = async () => {
    if (!searchEmail.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingresa un email para buscar",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await findStudentByEmail(searchEmail.trim());
      
      if (result.success && result.data) {
        setSearchResult({ found: true, uuid: result.data });
        toast({
          title: "Usuario encontrado",
          description: `UUID: ${result.data}`,
        });
      } else {
        setSearchResult({ found: false });
        toast({
          title: "Usuario no encontrado",
          description: "No se encontró un usuario con ese email",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error searching student:', error);
      toast({
        title: "Error",
        description: "Error al buscar el usuario",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Mail className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Gestión de Emails en Asignaciones</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Reconectar asignaciones huérfanas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Reconectar por Email
            </CardTitle>
            <CardDescription>
              Reconecta asignaciones huérfanas usando los emails almacenados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleReconnect}
              disabled={isReconnecting || loading}
              className="w-full"
            >
              {isReconnecting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Reconectando...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reconectar Asignaciones
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Validar consistencia */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Validar Consistencia
            </CardTitle>
            <CardDescription>
              Verifica que todos los emails estén sincronizados correctamente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleValidate}
              disabled={isValidating || loading}
              variant="outline"
              className="w-full"
            >
              {isValidating ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4 animate-spin" />
                  Validando...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Validar Emails
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Buscar usuario por email */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Buscar Usuario por Email
          </CardTitle>
          <CardDescription>
            Encuentra el UUID de un usuario usando su email
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Ingresa el email del usuario..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearchStudent()}
            />
            <Button onClick={handleSearchStudent} disabled={loading}>
              <Search className="h-4 w-4" />
            </Button>
          </div>
          
          {searchResult && (
            <div className="mt-4 p-3 rounded-lg border">
              {searchResult.found ? (
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Encontrado
                  </Badge>
                  <span className="text-sm font-mono break-all">
                    {searchResult.uuid}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    No encontrado
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    El usuario con email "{searchEmail}" no existe
                  </span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Información adicional */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Información importante</h4>
              <p className="text-sm text-blue-700 mt-1">
                • La sincronización automática de emails se activa en cada nueva asignación<br/>
                • Las funciones de reconexión son útiles después de importar datos<br/>
                • La validación detecta inconsistencias entre UUIDs y emails
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
