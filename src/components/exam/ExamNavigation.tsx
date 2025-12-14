
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2 } from "lucide-react";

interface ExamNavigationProps {
  currentQuestion: number;
  totalQuestions: number;
  onPrevious: () => void;
  onNext: () => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  isSubmitted?: boolean;
}

export const ExamNavigation = ({
  currentQuestion,
  totalQuestions,
  onPrevious,
  onNext,
  onSubmit,
  isSubmitting = false,
  isSubmitted = false
}: ExamNavigationProps) => {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={onPrevious}
            disabled={currentQuestion === 0 || isSubmitting || isSubmitted}
          >
            Anterior
          </Button>
          
          <div className="flex gap-2">
            {currentQuestion === totalQuestions - 1 ? (
              <Button 
                onClick={onSubmit} 
                className="bg-green-600 hover:bg-green-700"
                disabled={isSubmitting || isSubmitted}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : isSubmitted ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Enviado
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Enviar Examen
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={onNext}
                disabled={currentQuestion === totalQuestions - 1 || isSubmitting || isSubmitted}
              >
                Siguiente
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
