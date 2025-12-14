
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCourseValidation } from "@/hooks/useCourseValidation";
import { CourseValidationDialog } from "./CourseValidationDialog";
import { CourseImageUpload } from "./CourseImageUpload";
import type { Course, User } from "@/contexts/LMSContext";

interface CourseInfoFormProps {
  courseData: Course;
  setCourseData: (data: Course) => void;
  currentUser: User | null;
  users: User[];
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export const CourseInfoForm = ({
  courseData,
  setCourseData,
  currentUser,
  users,
  onSubmit,
  onCancel
}: CourseInfoFormProps) => {
  const [showValidationDialog, setShowValidationDialog] = useState(false);
  const { validationErrors, isValid } = useCourseValidation(courseData);
  const instructors = users.filter(user => user.role === 'instructor');

  // Parsear la duración actual para extraer número y unidad
  const parseDuration = (duration: string) => {
    const match = duration.match(/(\d+)\s*(días|día|meses|mes|semanas|semana)/i);
    if (match) {
      return {
        number: parseInt(match[1]),
        unit: match[2].toLowerCase().includes('mes') ? 'meses' : 'días'
      };
    }
    return { number: 1, unit: 'días' };
  };

  const { number: durationNumber, unit: durationUnit } = parseDuration(courseData.duration);

  const handleDurationChange = (field: 'number' | 'unit', value: string | number) => {
    const currentParsed = parseDuration(courseData.duration);
    const newNumber = field === 'number' ? Number(value) : currentParsed.number;
    const newUnit = field === 'unit' ? value : currentParsed.unit;
    
    // Validar que el número sea válido
    if (field === 'number' && (isNaN(newNumber) || newNumber < 1 || newNumber > 365)) {
      return; // No actualizar si el número no es válido
    }
    
    const newDuration = `${newNumber} ${newUnit}`;
    setCourseData({...courseData, duration: newDuration});
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValid) {
      setShowValidationDialog(true);
      return;
    }
    
    onSubmit(e);
  };

  return (
    <>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Editar Información del Curso</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFormSubmit} className="space-y-6">
            <div>
              <Label htmlFor="title">Título del Curso *</Label>
              <Input
                id="title"
                value={courseData.title}
                onChange={(e) => setCourseData({...courseData, title: e.target.value})}
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Descripción *</Label>
              <Textarea
                id="description"
                value={courseData.description}
                onChange={(e) => setCourseData({...courseData, description: e.target.value})}
                rows={4}
                required
              />
            </div>

            <div>
              <Label>Duración del Curso</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type="number"
                  min="1"
                  max="365"
                  value={durationNumber}
                  onChange={(e) => handleDurationChange('number', e.target.value)}
                  className="w-24"
                  placeholder="1"
                />
                <Select 
                  value={durationUnit} 
                  onValueChange={(value) => handleDurationChange('unit', value)}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="días">Días</SelectItem>
                    <SelectItem value="meses">Meses</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-gray-500 mt-1">Especifica la duración estimada del curso</p>
            </div>

            {currentUser?.role === 'admin' && (
              <div>
                <Label htmlFor="instructor">Instructor</Label>
                <Select 
                  value={courseData.instructor} 
                  onValueChange={(value) => {
                    const instructor = users.find(u => u.id === value);
                    setCourseData({
                      ...courseData, 
                      instructor: value,
                      instructorName: instructor?.name || ''
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((instructor) => (
                      <SelectItem key={instructor.id} value={instructor.id}>
                        {instructor.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="category">Categoría</Label>
              <Input
                id="category"
                value={courseData.category}
                onChange={(e) => setCourseData({...courseData, category: e.target.value})}
              />
            </div>

            <CourseImageUpload
              currentImageUrl={courseData.coverImage}
              onImageChange={(url) => setCourseData({...courseData, coverImage: url})}
            />

            <div>
              <Label htmlFor="passingGrade">Nota Mínima para Aprobar el Curso (%)</Label>
              <Input
                id="passingGrade"
                type="number"
                min="0"
                max="100"
                value={courseData.passingGrade}
                onChange={(e) => setCourseData({...courseData, passingGrade: parseInt(e.target.value) || 70})}
              />
              <p className="text-xs text-gray-500 mt-1">Calificación mínima requerida para considerar el curso como aprobado</p>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="published"
                checked={courseData.published}
                onCheckedChange={(checked) => setCourseData({...courseData, published: checked})}
              />
              <Label htmlFor="published">Curso publicado</Label>
            </div>

            <div className="flex gap-4">
              <Button type="submit" className="flex-1">
                Guardar y Finalizar
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <CourseValidationDialog
        isOpen={showValidationDialog}
        onClose={() => setShowValidationDialog(false)}
        errors={validationErrors}
      />
    </>
  );
};
