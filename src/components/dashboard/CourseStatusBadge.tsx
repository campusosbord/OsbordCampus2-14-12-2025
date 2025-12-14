
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, Circle, AlertTriangle } from "lucide-react";

interface CourseStatusBadgeProps {
  status: 'not_started' | 'in_progress' | 'completed' | 'expired' | 'expiring_soon';
  daysRemaining?: number;
}

export const CourseStatusBadge = ({ status, daysRemaining }: CourseStatusBadgeProps) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'completed':
        return {
          icon: CheckCircle,
          text: 'Completado',
          variant: 'default' as const,
          className: 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100/70 hover:text-green-800'
        };
      case 'expired':
        return {
          icon: AlertTriangle,
          text: 'Expirado',
          variant: 'destructive' as const,
          className: 'bg-destructive/10 text-destructive border-destructive/20 font-medium hover:bg-destructive/5 hover:text-destructive'
        };
      case 'expiring_soon':
        return {
          icon: Clock,
          text: daysRemaining ? `${daysRemaining} días` : 'Por vencer',
          variant: 'secondary' as const,
          className: 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100/70 hover:text-yellow-800'
        };
      case 'in_progress':
        return {
          icon: Clock,
          text: daysRemaining ? `${daysRemaining} días` : 'En progreso',
          variant: 'secondary' as const,
          className: 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100/70 hover:text-orange-800'
        };
      case 'not_started':
        return {
          icon: Circle,
          text: 'No iniciado',
          variant: 'outline' as const,
          className: 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-25 hover:text-gray-600'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <Badge 
      variant={config.variant} 
      className={`${config.className} flex items-center gap-1 text-xs font-medium px-2 py-1 transition-colors cursor-default`}
    >
      <Icon className="h-3 w-3" />
      {config.text}
    </Badge>
  );
};
