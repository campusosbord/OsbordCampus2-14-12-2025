
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Clock, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { Exam } from '@/contexts/LMSContext';
import { compareAnswers } from '@/utils/examDataValidator';

interface ExamResult {
  examId: string;
  studentId: string;
  answers: Record<string, string>;
  score: number;
  percentage: number;
  completedAt: Date;
}

interface ExamResultsProps {
  exam: Exam;
  result: ExamResult;
  onReturnToCourse: () => void;
  attemptNumber?: number;
  maxAttempts?: number;
  onRetryExam?: () => void;
}

export const ExamResults = ({ 
  exam, 
  result, 
  onReturnToCourse, 
  attemptNumber = 1, 
  maxAttempts = 2,
  onRetryExam
}: ExamResultsProps) => {
  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-100 text-green-800';
    if (percentage >= 80) return 'bg-blue-100 text-blue-800';
    if (percentage >= 70) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getGradeText = (percentage: number) => {
    if (percentage >= 90) return 'Excelente';
    if (percentage >= 80) return 'Muy Bien';
    if (percentage >= 70) return 'Bien';
    if (percentage >= 60) return 'Suficiente';
    return 'Insuficiente';
  };

  const totalQuestions = exam.questions.length;
  
  const correctAnswers = exam.questions.filter(q => {
    const studentAnswer = result.answers[q.id] || '';
    const isCorrect = compareAnswers(studentAnswer, q.correctAnswer);
    return isCorrect;
  }).length;
  
  const isLastAttempt = attemptNumber >= maxAttempts;
  const hasPerfectScore = result.percentage === 100;
  const shouldShowAnswers = isLastAttempt || hasPerfectScore;
  
  const canRetry = attemptNumber < maxAttempts && result.percentage < 100;
  const attemptsLeft = maxAttempts - attemptNumber;

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-4">
      {/* Results Header */}
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl md:text-2xl">Resultados del Examen</CardTitle>
          <p className="text-muted-foreground text-sm md:text-base break-words">{exam.title}</p>
          <p className="text-xs md:text-sm text-muted-foreground">
            Intento {attemptNumber} de {maxAttempts}
          </p>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="text-4xl md:text-6xl font-bold text-primary">
            {result.percentage}%
          </div>
          <Badge className={getGradeColor(result.percentage)} variant="secondary">
            {getGradeText(result.percentage)}
          </Badge>
          
          {canRetry && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
              <p className="text-yellow-800 font-medium text-sm">
                Tienes {attemptsLeft} intento{attemptsLeft !== 1 ? 's' : ''} restante{attemptsLeft !== 1 ? 's' : ''}
              </p>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="text-center">
              <div className="text-xl md:text-2xl font-bold text-green-600">{correctAnswers}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Respuestas Correctas</div>
            </div>
            <div className="text-center">
              <div className="text-xl md:text-2xl font-bold text-red-600">{totalQuestions - correctAnswers}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Respuestas Incorrectas</div>
            </div>
            <div className="text-center">
              <div className="text-xl md:text-2xl font-bold text-blue-600">{result.score}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Puntos Obtenidos</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {!shouldShowAnswers && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-yellow-800">
              <EyeOff className="h-5 w-5" />
              <p className="text-sm">
                Las respuestas correctas se mostrarán después de tu último intento 
                ({maxAttempts - attemptNumber} intento{maxAttempts - attemptNumber !== 1 ? 's' : ''} restante{maxAttempts - attemptNumber !== 1 ? 's' : ''}) 
                o si obtienes 100%.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Question Review */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
            {shouldShowAnswers ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            Revisión de Respuestas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {exam.questions.map((question, index) => {
            const userAnswer = result.answers[question.id] || '';
            const isCorrect = compareAnswers(userAnswer, question.correctAnswer);
            
            return (
              <div key={question.id} className="border rounded-lg p-4">
                <div className="flex flex-col sm:flex-row justify-between items-start mb-2 gap-2">
                  <h4 className="font-medium text-sm md:text-base break-words flex-1">
                    {index + 1}. {question.question}
                  </h4>
                  <div className="flex items-center gap-2 shrink-0">
                    {isCorrect ? (
                      <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 md:h-5 md:w-5 text-red-600" />
                    )}
                    <span className="text-xs md:text-sm font-medium">
                      {question.points} pts
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2 text-xs md:text-sm">
                  <div>
                    <span className="font-medium">Tu respuesta: </span>
                    <span className={isCorrect ? 'text-green-600' : 'text-red-600'}>
                      {userAnswer || 'Sin respuesta'}
                    </span>
                  </div>
                  
                  {!isCorrect && shouldShowAnswers && (
                    <div>
                      <span className="font-medium">Respuesta correcta: </span>
                      <span className="text-green-600">{question.correctAnswer}</span>
                    </div>
                  )}
                  
                  {!isCorrect && !shouldShowAnswers && (
                    <div className="text-gray-500 italic">
                      Respuesta correcta oculta hasta el último intento
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Completion Info and Actions */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground justify-center md:justify-start">
              <Clock className="h-4 w-4" />
              <span>Completado el {result.completedAt.toLocaleString()}</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              {canRetry && onRetryExam && (
                <Button 
                  onClick={onRetryExam} 
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto text-xs"
                >
                  <RotateCcw className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2" />
                  <span className="sm:hidden">Reintentar ({attemptsLeft})</span>
                  <span className="hidden sm:inline">Reintentar ({attemptsLeft} restante{attemptsLeft !== 1 ? 's' : ''})</span>
                </Button>
              )}
              <Button 
                onClick={onReturnToCourse}
                size="sm"
                className="w-full sm:w-auto text-xs"
              >
                Volver al Curso
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
