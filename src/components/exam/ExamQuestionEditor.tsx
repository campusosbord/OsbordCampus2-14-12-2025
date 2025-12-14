
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2 } from "lucide-react";
import type { ExamQuestion } from "@/contexts/LMSContext";

interface ExamQuestionEditorProps {
  question: ExamQuestion;
  questionIndex: number;
  onUpdate: (updates: Partial<ExamQuestion>) => void;
  onDelete: () => void;
}

export const ExamQuestionEditor = ({
  question,
  questionIndex,
  onUpdate,
  onDelete
}: ExamQuestionEditorProps) => {
  const handleCorrectAnswerChange = (selectedIndex: string) => {
    if (question.type === 'multiple_choice' && question.options) {
      const correctAnswer = question.options[parseInt(selectedIndex) - 1];
      onUpdate({ correctAnswer });
    }
  };

  const getCurrentCorrectAnswerIndex = () => {
    if (question.type === 'multiple_choice' && question.options) {
      const index = question.options.findIndex(option => option === question.correctAnswer);
      return index >= 0 ? (index + 1).toString() : '';
    }
    return '';
  };

  const handleTypeChange = (value: 'multiple_choice' | 'true_false') => {
    if (value === 'multiple_choice') {
      onUpdate({ 
        type: value,
        options: ['', '', '', ''], // 4 opciones completamente vacías
        correctAnswer: ''
      });
    } else {
      onUpdate({ 
        type: value,
        options: ['Verdadero', 'Falso'],
        correctAnswer: ''
      });
    }
  };

  return (
    <Card className="p-3 sm:p-4 lg:p-6">
      <div className="space-y-3 sm:space-y-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Pregunta {questionIndex + 1}</Label>
          <Input
            value={question.question}
            onChange={(e) => onUpdate({ question: e.target.value })}
            className="text-sm"
            placeholder="Escribe la pregunta aquí..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Tipo</Label>
            <Select 
              value={question.type} 
              onValueChange={handleTypeChange}
            >
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="multiple_choice">Opción Múltiple</SelectItem>
                <SelectItem value="true_false">Verdadero/Falso</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Puntos</Label>
            <Input
              type="number"
              value={question.points}
              onChange={(e) => onUpdate({ points: parseInt(e.target.value) || 0 })}
              className="text-sm"
            />
          </div>
        </div>

        {question.type === 'multiple_choice' && (
          <div className="space-y-2 sm:space-y-3">
            <Label className="text-sm font-medium">Opciones</Label>
            <div className="space-y-2">
              {question.options?.map((option, oIndex) => (
                <Input
                  key={oIndex}
                  value={option}
                  onChange={(e) => {
                    const newOptions = [...(question.options || [])];
                    newOptions[oIndex] = e.target.value;
                    onUpdate({ options: newOptions });
                  }}
                  className="text-sm"
                />
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label className="text-sm font-medium">Respuesta Correcta</Label>
          {question.type === 'true_false' ? (
            <Select 
              value={question.correctAnswer} 
              onValueChange={(value) => onUpdate({ correctAnswer: value })}
            >
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Verdadero">Verdadero</SelectItem>
                <SelectItem value="Falso">Falso</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Select 
              value={getCurrentCorrectAnswerIndex()}
              onValueChange={handleCorrectAnswerChange}
            >
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Selecciona la opción correcta" />
              </SelectTrigger>
              <SelectContent>
                {question.options?.map((option, index) => (
                  <SelectItem key={index} value={(index + 1).toString()}>
                    <div className="flex flex-col items-start">
                      <span className="font-medium text-sm">Opción {index + 1}</span>
                      <span className="text-xs text-gray-500 truncate max-w-[180px] sm:max-w-[200px]">
                        {option}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t">
          <Button
            variant="destructive"
            size="sm"
            onClick={onDelete}
            className="w-full sm:w-auto text-sm"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Eliminar Pregunta
          </Button>
        </div>
      </div>
    </Card>
  );
};
