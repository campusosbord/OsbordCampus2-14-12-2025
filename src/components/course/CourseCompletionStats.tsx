
import { Card, CardContent } from "@/components/ui/card";
import { Clock, CheckCircle, Target } from "lucide-react";

interface CourseCompletionStatsProps {
  actualStudyTime: string;
  completedLessonsCount: number;
  totalLessons: number;
  completedExams: number;
  totalExams: number;
}

export const CourseCompletionStats = ({
  actualStudyTime,
  completedLessonsCount,
  totalLessons,
  completedExams,
  totalExams
}: CourseCompletionStatsProps) => {
  // Count unique completed exams correctly
  const displayCompletedExams = Math.min(completedExams, totalExams);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardContent className="pt-6 text-center">
          <Clock className="h-8 w-8 text-blue-500 mx-auto mb-2" />
          <div className="text-2xl font-bold">{actualStudyTime}</div>
          <p className="text-sm text-muted-foreground">Tiempo estudiado</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 text-center">
          <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
          <div className="text-2xl font-bold">{completedLessonsCount}/{totalLessons}</div>
          <p className="text-sm text-muted-foreground">Lecciones completadas</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 text-center">
          <Target className="h-8 w-8 text-purple-500 mx-auto mb-2" />
          <div className="text-2xl font-bold">
            {totalExams > 0 ? `${displayCompletedExams}/${totalExams}` : 'N/A'}
          </div>
          <p className="text-sm text-muted-foreground">
            {totalExams > 0 ? 'Exámenes realizados' : 'Sin exámenes'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
