import { useEffect, useState } from 'react';
import { Clock, RefreshCw, AlertTriangle } from 'lucide-react';
import { OsbordLogo } from '@/components/OsbordLogo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMaintenanceMode } from '@/hooks/useMaintenanceMode';

const Maintenance = () => {
  const { maintenanceMode, loading } = useMaintenanceMode();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    // If maintenance mode is disabled, redirect to home instead of reloading
    if (!maintenanceMode.enabled) {
      window.location.href = '/';
    } else {
      window.location.reload();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/10 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/10 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="transform hover:scale-105 transition-transform duration-300">
            <OsbordLogo className="h-16 w-auto" />
          </div>
        </div>

        {/* Main Content */}
        <Card className="border-0 shadow-2xl bg-card/95 backdrop-blur-sm">
          <CardContent className="p-12 space-y-8">
            {/* Icon */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
                <div className="relative bg-primary/10 p-6 rounded-full">
                  <AlertTriangle className="h-16 w-16 text-primary animate-bounce" />
                </div>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Estamos trabajando
              </h1>
              <h2 className="text-2xl md:text-3xl font-semibold text-muted-foreground">
                para mejorar tu experiencia
              </h2>
            </div>

            {/* Message */}
            <div className="space-y-6">
              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg mx-auto">
                {maintenanceMode.message || 'Estamos trabajando para mejorar tu experiencia. Pronto estaremos de vuelta.'}
              </p>

              {maintenanceMode.estimated_return && (
                <div className="flex items-center justify-center gap-2 text-primary">
                  <Clock className="h-5 w-5" />
                  <span className="font-medium">
                    Estimamos estar de vuelta: {maintenanceMode.estimated_return}
                  </span>
                </div>
              )}
            </div>

            {/* Current Time */}
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Hora actual: {currentTime.toLocaleString('es-ES', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit'
                })}
              </div>

              {/* Refresh Button */}
              <Button 
                onClick={handleRefresh}
                variant="outline"
                className="group bg-background/50 hover:bg-primary hover:text-primary-foreground transition-all duration-300"
              >
                <RefreshCw className="h-4 w-4 mr-2 group-hover:rotate-180 transition-transform duration-300" />
                Verificar Estado
              </Button>
            </div>

            {/* Footer Message */}
            <div className="pt-6 border-t border-border/50">
              <p className="text-sm text-muted-foreground">
                Gracias por tu paciencia. Nos vemos pronto.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Additional Info */}
        <div className="text-xs text-muted-foreground">
          Si el problema persiste, contacta con el administrador del sistema.
        </div>
      </div>
    </div>
  );
};

export default Maintenance;