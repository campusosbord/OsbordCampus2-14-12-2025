
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import type { ExamQuestion as ExamQuestionType } from "@/contexts/LMSContext";

interface ExamQuestionProps {
  question: ExamQuestionType;
  answer: string;
  onAnswerChange: (answer: string) => void;
}

export const ExamQuestion = memo(({ question, answer, onAnswerChange }: ExamQuestionProps) => {
  // FIXED: Removed console.log that was causing infinite render loops
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {question.question}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {question.points} punto{question.points !== 1 ? 's' : ''}
        </p>
      </CardHeader>
      <CardContent>
        {question.type === 'multiple_choice' && question.options && (
          <RadioGroup
            value={answer || ''}
            onValueChange={onAnswerChange}
          >
            {question.options.map((option, index) => (
              <div key={`${question.id}-${index}-${option}`} className="flex items-center space-x-2">
                <RadioGroupItem value={option} id={`${question.id}-option-${index}`} />
                <Label htmlFor={`${question.id}-option-${index}`} className="cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}

        {question.type === 'true_false' && (
          <RadioGroup
            value={answer || ''}
            onValueChange={onAnswerChange}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="Verdadero" id={`${question.id}-true`} />
              <Label htmlFor={`${question.id}-true`} className="cursor-pointer">Verdadero</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="Falso" id={`${question.id}-false`} />
              <Label htmlFor={`${question.id}-false`} className="cursor-pointer">Falso</Label>
            </div>
          </RadioGroup>
        )}
      </CardContent>
    </Card>
  );
});

ExamQuestion.displayName = 'ExamQuestion';
