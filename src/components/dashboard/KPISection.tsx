
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Users, Trophy, Clock, Target, BookOpen, Award } from "lucide-react";
import { useLMS } from "@/contexts/LMSContext";
import { useKPICalculations } from "@/hooks/useKPICalculations";

export const KPISection = () => {
  const { currentUser } = useLMS();

  if (!currentUser || currentUser.role === 'student') {
    return null;
  }

  const kpiData = useKPICalculations(currentUser);

  const kpiCards = [
    {
      title: "Tasa de Finalización",
      value: `${kpiData.completionRate.toFixed(1)}%`,
      icon: Trophy,
      color: kpiData.completionRate >= 70 ? "text-green-600" : kpiData.completionRate >= 50 ? "text-yellow-600" : "text-red-600",
      bgColor: kpiData.completionRate >= 70 ? "bg-green-50" : kpiData.completionRate >= 50 ? "bg-yellow-50" : "bg-red-50",
      description: "Cursos completados vs asignados"
    },
    {
      title: "Tasa de Aprobación",
      value: `${kpiData.approvalRate.toFixed(1)}%`,
      icon: Award,
      color: kpiData.approvalRate >= 80 ? "text-green-600" : kpiData.approvalRate >= 60 ? "text-yellow-600" : "text-red-600",
      bgColor: kpiData.approvalRate >= 80 ? "bg-green-50" : kpiData.approvalRate >= 60 ? "bg-yellow-50" : "bg-red-50",
      description: "Cursos aprobados vs completados"
    },
    {
      title: "Calificación Promedio",
      value: `${kpiData.averageGrade.toFixed(1)}%`,
      icon: Target,
      color: kpiData.averageGrade >= 80 ? "text-green-600" : kpiData.averageGrade >= 70 ? "text-yellow-600" : "text-red-600",
      bgColor: kpiData.averageGrade >= 80 ? "bg-green-50" : kpiData.averageGrade >= 70 ? "bg-yellow-50" : "bg-red-50",
      description: "Promedio de todas las calificaciones"
    },
    {
      title: "Completados Este Mes",
      value: kpiData.monthlyCompletions.toString(),
      icon: BookOpen,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      description: "Cursos finalizados en los últimos 30 días"
    },
    {
      title: "Estudiantes Activos",
      value: kpiData.activeAssignments.toString(),
      icon: Users,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      description: "Asignaciones actualmente en progreso"
    },
    {
      title: "Tiempo Promedio",
      value: `${kpiData.averageCompletionTime} días`,
      icon: Clock,
      color: kpiData.averageCompletionTime <= 30 ? "text-green-600" : kpiData.averageCompletionTime <= 60 ? "text-yellow-600" : "text-red-600",
      bgColor: kpiData.averageCompletionTime <= 30 ? "bg-green-50" : kpiData.averageCompletionTime <= 60 ? "bg-yellow-50" : "bg-red-50",
      description: "Días promedio para completar cursos"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Indicadores Clave de Rendimiento (KPIs)
          <Badge variant="secondary">
            {currentUser.role === 'admin' ? 'Global' : 'Mis Cursos'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpiCards.map((kpi, index) => {
            const Icon = kpi.icon;
            return (
              <div
                key={index}
                className={`p-4 rounded-lg border ${kpi.bgColor} transition-all hover:shadow-md`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                    <Icon className={`h-5 w-5 ${kpi.color}`} />
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-bold ${kpi.color}`}>
                      {kpi.value}
                    </p>
                  </div>
                </div>
                <h3 className="font-medium text-gray-900 mb-1">{kpi.title}</h3>
                <p className="text-xs text-gray-500">{kpi.description}</p>
              </div>
            );
          })}
        </div>

        {/* Summary Section */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Resumen de Performance</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-600">
                • <strong>{kpiData.totalCompletions}</strong> cursos completados en total
              </p>
              <p className="text-gray-600">
                • <strong>{kpiData.expiredAssignments}</strong> asignaciones expiradas
              </p>
            </div>
            <div>
              <p className="text-gray-600">
                • <strong>{kpiData.activeAssignments}</strong> estudiantes activos
              </p>
              <p className="text-gray-600">
                • Tasa de abandono: <strong>{kpiData.abandonmentRate.toFixed(1)}%</strong>
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
