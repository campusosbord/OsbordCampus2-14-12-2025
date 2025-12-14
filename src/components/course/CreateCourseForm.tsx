
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { CourseImageUpload } from "./CourseImageUpload";
import { User } from "@/contexts/LMSContext";

interface CreateCourseFormProps {
  onSubmit: (courseData: any) => void;
  onCancel: () => void;
  currentUser: User | null;
  users: User[];
}

export const CreateCourseForm = ({ onSubmit, onCancel, currentUser, users }: CreateCourseFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [courseData, setCourseData] = useState({
    title: '',
    description: '',
    instructor: currentUser?.id || '',
    instructorName: currentUser?.name || '',
    duration: '1 días',
    category: '',
    coverImage: '',
    published: false,
    passingGrade: 70,
  });

  const instructors = users.filter(user => user.role === 'instructor');

  // Parsear la duración actual para extraer número y unidad
  const parseDuration = (duration: string) => {
    const match = duration.match(/(\d+)\s*(días|día|meses|mes)/i);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting) return; // Prevent double submission
    
    setIsSubmitting(true);
    try {
      await Promise.resolve(onSubmit(courseData));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-lg sm:text-xl">Crear Nuevo Curso</CardTitle>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Título del Curso *</Label>
            <Input
              id="title"
              value={courseData.title}
              onChange={(e) => setCourseData({...courseData, title: e.target.value})}
              placeholder="Introduce el título del curso"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción *</Label>
            <Textarea
              id="description"
              value={courseData.description}
              onChange={(e) => setCourseData({...courseData, description: e.target.value})}
              placeholder="Describe el contenido y objetivos del curso"
              rows={4}
              required
              className="resize-none"
            />
          </div>

          <div className="space-y-2">
            <Label>Duración del Curso</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="number"
                min="1"
                max="365"
                value={durationNumber}
                onChange={(e) => handleDurationChange('number', e.target.value)}
                className="flex-1 min-w-0"
                placeholder="1"
              />
              <Select 
                value={durationUnit} 
                onValueChange={(value) => handleDurationChange('unit', value)}
              >
                <SelectTrigger className="flex-1 min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="días">Días</SelectItem>
                  <SelectItem value="meses">Meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-gray-500">Especifica la duración estimada del curso</p>
          </div>

          {currentUser?.role === 'admin' && (
            <div className="space-y-2">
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
                  <SelectValue placeholder="Seleccionar instructor" />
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

          <div className="space-y-2">
            <Label htmlFor="category">Categoría</Label>
            <Input
              id="category"
              value={courseData.category}
              onChange={(e) => setCourseData({...courseData, category: e.target.value})}
              placeholder="ej: Programación, Matemáticas"
            />
          </div>

          <CourseImageUpload
            currentImageUrl={courseData.coverImage}
            onImageChange={(url) => setCourseData({...courseData, coverImage: url})}
          />

          <div className="space-y-2">
            <Label htmlFor="passingGrade">Nota Mínima para Aprobar el Curso (%)</Label>
            <Input
              id="passingGrade"
              type="number"
              min="0"
              max="100"
              value={courseData.passingGrade}
              onChange={(e) => setCourseData({...courseData, passingGrade: parseInt(e.target.value) || 70})}
            />
            <p className="text-xs text-gray-500">Calificación mínima requerida para considerar el curso como aprobado</p>
          </div>

          <div className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
            <Switch
              id="published"
              checked={courseData.published}
              onCheckedChange={(checked) => setCourseData({...courseData, published: checked})}
            />
            <Label htmlFor="published" className="text-sm">Publicar curso inmediatamente</Label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
            <Button type="submit" className="flex-1 sm:flex-none" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creando...
                </>
              ) : (
                "Crear Curso"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1 sm:flex-none" disabled={isSubmitting}>
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
