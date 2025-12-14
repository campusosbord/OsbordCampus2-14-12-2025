
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Book } from "lucide-react";

interface CourseProgressProps {
  progressPercentage: number;
  completedCount: number;
  totalLessons: number;
  totalExams?: number;
  totalItems?: number;
  completedLessons?: number;
  completedExams?: number;
}

export const CourseProgress = ({ 
  progressPercentage, 
  completedCount, 
  totalLessons, 
  totalExams = 0,
  totalItems,
  completedLessons = 0,
  completedExams = 0
}: CourseProgressProps) => {
  const displayTotal = totalItems || totalLessons;
  
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <Book className="h-5 w-5" />
        Contenido del Curso
      </CardTitle>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Progreso</span>
          <span>{Math.round(progressPercentage)}%</span>
        </div>
        <Progress value={progressPercentage} />
        <p className="text-xs text-muted-foreground">
          {completedCount} de {displayTotal} elementos completados
          {totalLessons > 0 && totalExams > 0 && (
            <span className="block">
              ({completedLessons}/{totalLessons} lecciones + {completedExams}/{totalExams} exámenes)
            </span>
          )}
          {totalLessons > 0 && totalExams === 0 && (
            <span className="block">({completedLessons}/{totalLessons} lecciones)</span>
          )}
          {totalLessons === 0 && totalExams > 0 && (
            <span className="block">({completedExams}/{totalExams} exámenes)</span>
          )}
        </p>
      </div>
    </CardHeader>
  );
};
