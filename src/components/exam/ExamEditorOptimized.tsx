import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Trash2, Plus, CheckCircle, AlertTriangle } from "lucide-react";
import { ExamQuestionEditorOptimized } from "./ExamQuestionEditorOptimized";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";
import { useState, useEffect, memo } from "react";
import type { Exam, ExamQuestion } from "@/contexts/LMSContext";
import { useToast } from "@/hooks/use-toast";
import { validateExamComplete } from "@/utils/examValidationUtils";

interface ExamEditorOptimizedProps {
  exam: Exam;
  onUpdate: (updates: Partial<Exam>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onAddQuestion: () => void;
  onUpdateQuestion: (questionId: string, updates: Partial<ExamQuestion>) => void;
  onDeleteQuestion: (questionId: string) => void;
}

export const ExamEditorOptimized = memo(({
  exam,
  onUpdate,
  onSave,
  onCancel,
  onDelete,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion
}: ExamEditorOptimizedProps) => {
  const { toast } = useToast();
  
  // Local state for immediate UI updates
  const [localTitle, setLocalTitle] = useState(exam.title);
  const [localDescription, setLocalDescription] = useState(exam.description);
  const [localDuration, setLocalDuration] = useState(exam.duration);
  const [localMaxAttempts, setLocalMaxAttempts] = useState(exam.maxAttempts || 2);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Sync with external changes
  useEffect(() => {
    setLocalTitle(exam.title);
    setLocalDescription(exam.description);
    setLocalDuration(exam.duration);
    setLocalMaxAttempts(exam.maxAttempts || 2);
  }, [exam.title, exam.description, exam.duration, exam.maxAttempts]);

  const { debouncedUpdate, updateNow } = useDebounceUpdate({
    delay: 3000,
    onUpdate: (updates) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Exam debounced update:', updates);
      }
      onUpdate(updates);
    }
  });

  const handleTitleChange = (value: string) => {
    setLocalTitle(value);
    debouncedUpdate({ title: value });
  };

  const handleDescriptionChange = (value: string) => {
    setLocalDescription(value);
    debouncedUpdate({ description: value });
  };

  const handleDurationChange = (value: string) => {
    setLocalDuration(value);
    debouncedUpdate({ duration: value });
  };

  const handleMaxAttemptsChange = (value: string) => {
    const attempts = parseInt(value);
    setLocalMaxAttempts(attempts);
    onUpdate({ maxAttempts: attempts });
  };

  const handleSave = async () => {
    // Create exam object with current local values for validation
    const examToValidate = {
      ...exam,
      title: localTitle,
      description: localDescription,
      duration: localDuration,
      maxAttempts: localMaxAttempts
    };
    
    // Validación crítica: verificar si el examen tiene preguntas
    const hasQuestions = exam.questions && exam.questions.length > 0;
    
    if (!hasQuestions) {
      toast({
        title: "⚠️ Examen Sin Preguntas",
        description: "No puedes guardar un examen sin preguntas. Agrega al menos una pregunta o elimina este examen.",
        variant: "destructive",
      });
      return;
    }
    
    const validationErrors = validateExamComplete(examToValidate);
    
    if (validationErrors.length > 0) {
      // Show the first validation error
      const firstError = validationErrors[0];
      toast({
        title: "Error de Validación",
        description: firstError.message,
        variant: "destructive",
      });
      return;
    }
    
    setIsSaving(true);
    try {
      // Force immediate update of all current values
      await updateNow({
        title: localTitle,
        description: localDescription,
        duration: localDuration,
        maxAttempts: localMaxAttempts
      });
      
      // Call the parent save handler
      onSave();
      
      // Show success feedback
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
      
      toast({
        title: "Guardado",
        description: "Examen válido guardado exitosamente",
      });
    } catch (error) {
      console.error('Error saving exam:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar el examen",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    const hasQuestions = exam.questions && exam.questions.length > 0;
    
    if (!hasQuestions) {
      if (window.confirm('Este examen no tiene preguntas y debe ser eliminado. ¿Confirmas la eliminación?')) {
        onDelete();
      }
    } else {
      if (window.confirm('¿Estás seguro de que quieres eliminar este examen completo con todas sus preguntas?')) {
        onDelete();
      }
    }
  };

  const hasQuestions = exam.questions && exam.questions.length > 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      {!hasQuestions && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-md">
          <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-orange-700">Examen sin preguntas</p>
            <p className="text-orange-600">Este examen no es funcional hasta que agregues al menos una pregunta.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Título</Label>
          <Input
            value={localTitle}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">Duración</Label>
          <Input
            value={localDuration}
            onChange={(e) => handleDurationChange(e.target.value)}
            className="text-sm"
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label className="text-sm font-medium">Descripción</Label>
        <Textarea
          value={localDescription}
          onChange={(e) => handleDescriptionChange(e.target.value)}
          className="text-sm resize-none"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Intentos Máximos Permitidos</Label>
        <Select 
          value={localMaxAttempts.toString()} 
          onValueChange={handleMaxAttemptsChange}
        >
          <SelectTrigger className="text-sm">
            <SelectValue placeholder="Seleccionar intentos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 intento</SelectItem>
            <SelectItem value="2">2 intentos</SelectItem>
            <SelectItem value="3">3 intentos</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-gray-500 mt-1">
          Número máximo de intentos que tendrán los estudiantes para este examen específico
        </p>
      </div>

      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <h5 className="font-medium text-sm">
            Preguntas {!hasQuestions && <span className="text-orange-500">(¡Requeridas!)</span>}
          </h5>
          <Button onClick={onAddQuestion} size="sm" className="w-full sm:w-auto text-sm">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Pregunta
          </Button>
        </div>

        <div className="space-y-3 sm:space-y-4">
          {exam.questions.map((question, qIndex) => (
            <ExamQuestionEditorOptimized
              key={question.id}
              question={question}
              questionIndex={qIndex}
              onUpdate={(updates) => onUpdateQuestion(question.id, updates)}
              onDelete={() => onDeleteQuestion(question.id)}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 sm:items-center">
        <Button 
          onClick={handleSave} 
          size="sm"
          disabled={isSaving || !hasQuestions}
          className="relative w-full sm:w-auto text-sm"
          variant={!hasQuestions ? "outline" : "default"}
        >
          {justSaved ? (
            <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {isSaving ? 'Guardando...' : justSaved ? 'Guardado' : !hasQuestions ? 'Agregar Preguntas Primero' : 'Guardar'}
        </Button>
        <Button variant="outline" onClick={onCancel} size="sm" className="w-full sm:w-auto text-sm">
          Cancelar
        </Button>
        <Button 
          variant="destructive" 
          onClick={handleDelete} 
          size="sm" 
          className="w-full sm:w-auto text-sm"
        >
          <Trash2 className="h-4 w-4 mr-2 sm:mr-0" />
          <span className="sm:hidden">{!hasQuestions ? 'Eliminar Examen Vacío' : 'Eliminar'}</span>
        </Button>
        {justSaved && (
          <span className="text-xs text-green-600 flex items-center gap-1 mt-2 sm:mt-0">
            <CheckCircle className="h-3 w-3" />
            Cambios guardados
          </span>
        )}
      </div>
    </div>
  );
});

ExamEditorOptimized.displayName = 'ExamEditorOptimized';
