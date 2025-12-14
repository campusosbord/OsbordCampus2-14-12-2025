
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

interface ExamHeaderProps {
  title: string;
  description: string;
  timeLeft: number;
  onCancel: () => void;
}

export const ExamHeader = ({ title, description, timeLeft, onCancel }: ExamHeaderProps) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3">
          <div className="text-center md:text-left">
            <CardTitle className="text-lg md:text-xl lg:text-2xl break-words">{title}</CardTitle>
            <p className="text-sm text-muted-foreground break-words mt-1">{description}</p>
          </div>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="flex items-center gap-2 order-2 sm:order-1">
              <Clock className="h-4 w-4" />
              <span className={`font-mono text-sm md:text-base ${timeLeft < 300 ? 'text-red-600' : ''}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
            <Button 
              variant="outline" 
              onClick={onCancel}
              size="sm"
              className="order-1 sm:order-2 w-full sm:w-auto"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
};
