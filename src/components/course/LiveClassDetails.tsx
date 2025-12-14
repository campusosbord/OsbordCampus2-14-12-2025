
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Video, ExternalLink, User, FileText } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { normalizeUrl } from "@/lib/urlUtils";
import { getCourseAccessMode } from "@/utils/courseInteractionUtils";
import type { LiveClass } from "@/contexts/LMSContext";

interface LiveClassDetailsProps {
  liveClass: LiveClass;
  isCourseCompleted?: boolean;
}

export const LiveClassDetails = ({ liveClass, isCourseCompleted = false }: LiveClassDetailsProps) => {
  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'zoom':
        return '🎥';
      case 'google-meet':
        return '📹';
      case 'discord':
        return '🎮';
      default:
        return '💻';
    }
  };

  const getPlatformName = (liveClass: LiveClass) => {
    if (liveClass.platform === 'other') {
      return liveClass.customPlatformName || 'Otro';
    }
    switch (liveClass.platform) {
      case 'zoom':
        return 'Zoom';
      case 'google-meet':
        return 'Google Meet';
      case 'discord':
        return 'Discord';
      default:
        return 'Desconocido';
    }
  };

  const getClassStatus = () => {
    const now = new Date();
    const classDate = new Date(liveClass.scheduledDate);
    const [hours, minutes] = liveClass.scheduledTime.split(':').map(Number);
    classDate.setHours(hours, minutes, 0, 0);
    
    const diffMs = classDate.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < -2) {
      return { status: 'Finalizada', variant: 'secondary' as const };
    } else if (diffHours < 0) {
      return { status: 'En vivo', variant: 'destructive' as const };
    } else if (diffHours < 24) {
      return { status: 'Próxima', variant: 'default' as const };
    } else {
      return { status: 'Programada', variant: 'outline' as const };
    }
  };

  const classStatus = getClassStatus();
  const accessMode = getCourseAccessMode(isCourseCompleted);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5 text-purple-600" />
            {liveClass.title}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={classStatus.variant}>
              {classStatus.status}
            </Badge>
            {isCourseCompleted && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Solo lectura
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Descripción */}
        {liveClass.description && (
          <div>
            <h4 className="font-medium text-sm mb-2">Descripción</h4>
            <p className="text-sm text-muted-foreground">{liveClass.description}</p>
          </div>
        )}

        {/* Información de programación */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <div>
              <p className="text-xs text-muted-foreground">Fecha</p>
              <p className="text-sm font-medium">
                {format(liveClass.scheduledDate, "PPP", { locale: es })}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-green-600" />
            <div>
              <p className="text-xs text-muted-foreground">Hora</p>
              <p className="text-sm font-medium">{liveClass.scheduledTime}</p>
            </div>
          </div>
        </div>

        {/* Plataforma */}
        <div className="flex items-center gap-2">
          <span className="text-lg">{getPlatformIcon(liveClass.platform)}</span>
          <div>
            <p className="text-xs text-muted-foreground">Plataforma</p>
            <p className="text-sm font-medium">{getPlatformName(liveClass)}</p>
          </div>
        </div>

        {/* Enlace de reunión */}
        {liveClass.meetingLink && (
          <div>
            <h4 className="font-medium text-sm mb-2">Enlace de la reunión</h4>
            <Button
              onClick={() => window.open(normalizeUrl(liveClass.meetingLink), '_blank')}
              className="w-full"
              variant={classStatus.status === 'En vivo' ? 'destructive' : 'default'}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              {classStatus.status === 'En vivo' ? 'Unirse ahora' : 'Acceder a la reunión'}
            </Button>
            {isCourseCompleted && (
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Puedes acceder al enlace, pero este curso está completado.
              </p>
            )}
          </div>
        )}

        {/* Notas */}
        {liveClass.notes && (
          <div>
            <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Notas adicionales
            </h4>
            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {liveClass.notes}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
