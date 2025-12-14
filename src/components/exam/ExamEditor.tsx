
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Trash2, Plus } from "lucide-react";
import { ExamQuestionEditor } from "./ExamQuestionEditor";
import type { Exam, ExamQuestion } from "@/contexts/LMSContext";

interface ExamEditorProps {
  exam: Exam;
  onUpdate: (updates: Partial<Exam>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onAddQuestion: () => void;
  onUpdateQuestion: (questionId: string, updates: Partial<ExamQuestion>) => void;
  onDeleteQuestion: (questionId: string) => void;
}

export const ExamEditor = ({
  exam,
  onUpdate,
  onSave,
  onCancel,
  onDelete,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion
}: ExamEditorProps) => {
  return (
    <div className="space-y-4 p-3 sm:p-4 lg:p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Título</Label>
          <Input
            value={exam.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className="text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">Duración</Label>
          <Input
            value={exam.duration}
            onChange={(e) => onUpdate({ duration: e.target.value })}
            className="text-sm"
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label className="text-sm font-medium">Descripción</Label>
        <Textarea
          value={exam.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          className="text-sm resize-none"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Intentos Máximos Permitidos</Label>
        <Select 
          value={exam.maxAttempts?.toString() || "2"} 
          onValueChange={(value) => onUpdate({ maxAttempts: parseInt(value) })}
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
          <h5 className="font-medium text-sm">Preguntas</h5>
          <Button onClick={onAddQuestion} size="sm" className="w-full sm:w-auto text-sm">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Pregunta
          </Button>
        </div>

        <div className="space-y-3 sm:space-y-4">
          {exam.questions.map((question, qIndex) => (
            <ExamQuestionEditor
              key={question.id}
              question={question}
              questionIndex={qIndex}
              onUpdate={(updates) => onUpdateQuestion(question.id, updates)}
              onDelete={() => onDeleteQuestion(question.id)}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 pt-4 border-t">
        <Button onClick={onSave} size="sm" className="w-full sm:w-auto text-sm">
          <Save className="h-4 w-4 mr-2" />
          Guardar
        </Button>
        <Button variant="outline" onClick={onCancel} size="sm" className="w-full sm:w-auto text-sm">
          Cancelar
        </Button>
        <Button variant="destructive" onClick={onDelete} size="sm" className="w-full sm:w-auto text-sm">
          <Trash2 className="h-4 w-4 mr-2 sm:mr-0" />
          <span className="sm:hidden">Eliminar</span>
        </Button>
      </div>
    </div>
  );
};
