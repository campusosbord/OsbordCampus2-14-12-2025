
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ExamProgressProps {
  currentQuestion: number;
  totalQuestions: number;
}

export const ExamProgress = ({ currentQuestion, totalQuestions }: ExamProgressProps) => {
  const progress = ((currentQuestion + 1) / totalQuestions) * 100;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium">
            Pregunta {currentQuestion + 1} de {totalQuestions}
          </span>
          <span className="text-sm text-muted-foreground">
            {Math.round(progress)}% completado
          </span>
        </div>
        <Progress value={progress} className="w-full" />
      </CardContent>
    </Card>
  );
};
