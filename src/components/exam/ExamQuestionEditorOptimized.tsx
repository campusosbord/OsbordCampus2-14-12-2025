
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2 } from "lucide-react";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";
import { useState, useEffect, memo } from "react";
import type { ExamQuestion } from "@/contexts/LMSContext";

interface ExamQuestionEditorOptimizedProps {
  question: ExamQuestion;
  questionIndex: number;
  onUpdate: (updates: Partial<ExamQuestion>) => void;
  onDelete: () => void;
}

export const ExamQuestionEditorOptimized = memo(({
  question,
  questionIndex,
  onUpdate,
  onDelete
}: ExamQuestionEditorOptimizedProps) => {
  // Local state for immediate UI updates
  const [localQuestion, setLocalQuestion] = useState(question.question);
  const [localOptions, setLocalOptions] = useState(question.options || []);
  const [localPoints, setLocalPoints] = useState(question.points);

  // Sync with external changes
  useEffect(() => {
    setLocalQuestion(question.question);
    setLocalOptions(question.options || []);
    setLocalPoints(question.points);
  }, [question.question, question.options, question.points]);

  // Reduced debounced updates to 1 second for options
  const { debouncedUpdate } = useDebounceUpdate({
    delay: 1000,
    onUpdate: (updates) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Question debounced update:', updates);
      }
      onUpdate(updates);
    }
  });

  // Validation function to check if options are fully synced
  const areOptionsFullySynced = () => {
    if (question.type !== 'multiple_choice') return true;
    
    const questionOptions = question.options || [];
    
    // Check if arrays have same length
    if (questionOptions.length !== localOptions.length) return false;
    
    // Check if all options are synced and not empty
    for (let i = 0; i < questionOptions.length; i++) {
      if (questionOptions[i] !== localOptions[i] || !questionOptions[i]?.trim()) {
        return false;
      }
    }
    
    return questionOptions.every(option => option && option.trim().length > 0);
  };

  const handleQuestionChange = (value: string) => {
    setLocalQuestion(value);
    debouncedUpdate({ question: value });
  };

  const handlePointsChange = (value: string) => {
    const points = parseInt(value) || 0;
    setLocalPoints(points);
    debouncedUpdate({ points });
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...localOptions];
    newOptions[index] = value;
    setLocalOptions(newOptions);
    
    // Clear correct answer immediately when options change
    if (question.correctAnswer) {
      onUpdate({ correctAnswer: '' });
    }
    
    debouncedUpdate({ options: newOptions });
  };

  const handleCorrectAnswerChange = (selectedIndex: string) => {
    if (question.type === 'multiple_choice' && question.options && areOptionsFullySynced()) {
      const correctAnswer = question.options[parseInt(selectedIndex) - 1];
      onUpdate({ correctAnswer }); // Immediate update for select
    }
  };

  const getCurrentCorrectAnswerIndex = () => {
    if (question.type === 'multiple_choice' && question.options && areOptionsFullySynced()) {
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
        correctAnswer: '' // SIN respuesta por defecto
      });
    } else {
      onUpdate({ 
        type: value,
        options: ['Verdadero', 'Falso'],
        correctAnswer: '' // SIN respuesta por defecto
      });
    }
  };

  const handleCorrectAnswerChangeBoolean = (value: string) => {
    onUpdate({ correctAnswer: value }); // Immediate update for select
  };

  const isDropdownDisabled = question.type === 'multiple_choice' && !areOptionsFullySynced();

  return (
    <Card className="p-3 sm:p-4">
      <div className="space-y-3 sm:space-y-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Pregunta {questionIndex + 1}</Label>
          <Input
            value={localQuestion}
            onChange={(e) => handleQuestionChange(e.target.value)}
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
              value={localPoints}
              onChange={(e) => handlePointsChange(e.target.value)}
              className="text-sm"
            />
          </div>
        </div>

        {question.type === 'multiple_choice' && (
          <div className="space-y-2 sm:space-y-3">
            <Label className="text-sm font-medium">Opciones</Label>
            <div className="space-y-2">
              {localOptions.map((option, oIndex) => (
                <Input
                  key={oIndex}
                  value={option}
                  onChange={(e) => handleOptionChange(oIndex, e.target.value)}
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
              value={question.correctAnswer || ''} 
              onValueChange={handleCorrectAnswerChangeBoolean}
            >
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Selecciona la respuesta correcta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Verdadero">Verdadero</SelectItem>
                <SelectItem value="Falso">Falso</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <>
              <Select 
                value={getCurrentCorrectAnswerIndex()}
                onValueChange={handleCorrectAnswerChange}
                disabled={isDropdownDisabled}
              >
                <SelectTrigger className={`text-sm ${isDropdownDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <SelectValue placeholder={
                    isDropdownDisabled 
                      ? "Esperando que se carguen las opciones..." 
                      : "Selecciona la opción correcta"
                  } />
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
              {isDropdownDisabled && (
                <p className="text-xs text-gray-500 mt-1">
                  Completa todas las opciones para poder seleccionar la respuesta correcta
                </p>
              )}
            </>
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
});

ExamQuestionEditorOptimized.displayName = 'ExamQuestionEditorOptimized';
