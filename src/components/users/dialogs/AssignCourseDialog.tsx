
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock } from "lucide-react";
import { User, Course } from "@/contexts/types";
import { useEffect } from "react";

interface AssignCourseDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  assigningUser: User | null;
  selectedCourse: string;
  setSelectedCourse: (courseId: string) => void;
  courseDuration: string;
  setCourseDuration: (duration: string) => void;
  courseDurationUnit: string;
  setCourseDurationUnit: (unit: string) => void;
  availableCourses: Course[];
  onAssignCourse: () => void;
  userAssignments?: any[]; // For filtering already assigned courses
}

export const AssignCourseDialog = ({
  isOpen,
  setIsOpen,
  assigningUser,
  selectedCourse,
  setSelectedCourse,
  courseDuration,
  setCourseDuration,
  courseDurationUnit,
  setCourseDurationUnit,
  availableCourses,
  onAssignCourse,
  userAssignments = []
}: AssignCourseDialogProps) => {
  
  // ADDED: Debug logging when dialog opens
  useEffect(() => {
    if (isOpen && assigningUser) {
      console.log('🎯 Assignment dialog opened:', {
        user: assigningUser.name,
        userId: assigningUser.id,
        availableCoursesCount: availableCourses.length,
        availableCourses: availableCourses.map(c => ({ id: c.id, title: c.title })),
        userAssignments: userAssignments.length
      });
    }
  }, [isOpen, assigningUser, availableCourses, userAssignments]);

  const getMinValue = (unit: string) => {
    return unit === 'minutes' ? 1 : 1;
  };

  const getMaxValue = (unit: string) => {
    switch (unit) {
      case 'minutes': return 60 * 24 * 30; // Max 30 días en minutos
      case 'days': return 365;
      case 'months': return 12;
      default: return 365;
    }
  };

  // Filter out courses that are already assigned to this user
  const getAvailableCoursesForUser = () => {
    if (!assigningUser) return availableCourses;
    
    const assignedCourseIds = userAssignments
      .filter(assignment => assignment.student_id === assigningUser.id)
      .map(assignment => assignment.course_id);
    
    const filtered = availableCourses.filter(course => !assignedCourseIds.includes(course.id));
    
    console.log('📋 Filtering courses for user:', {
      totalCourses: availableCourses.length,
      assignedCourseIds,
      filteredCount: filtered.length,
      filtered: filtered.map(c => ({ id: c.id, title: c.title }))
    });
    
    return filtered;
  };

  const availableCoursesForUser = getAvailableCoursesForUser();

  // ADDED: Handle course selection with logging
  const handleCourseSelection = (courseId: string) => {
    const selectedCourseData = availableCoursesForUser.find(c => c.id === courseId);
    console.log('📝 Course selected:', {
      courseId,
      courseName: selectedCourseData?.title,
      duration: courseDuration,
      durationUnit: courseDurationUnit
    });
    setSelectedCourse(courseId);
  };

  // ADDED: Handle duration changes with validation
  const handleDurationChange = (value: string) => {
    const numValue = parseInt(value);
    const min = getMinValue(courseDurationUnit);
    const max = getMaxValue(courseDurationUnit);
    
    console.log('⏱️ Duration changed:', {
      value,
      numValue,
      unit: courseDurationUnit,
      min,
      max,
      isValid: numValue >= min && numValue <= max
    });
    
    setCourseDuration(value);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Asignar Curso</DialogTitle>
        </DialogHeader>
        {assigningUser && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-2">
                Asignar curso a: <span className="font-medium">{assigningUser.name}</span>
              </p>
            </div>
            
            <div>
              <Label htmlFor="course-select">Seleccionar Curso</Label>
              <Select value={selectedCourse} onValueChange={handleCourseSelection}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un curso" />
                </SelectTrigger>
                <SelectContent>
                  {availableCoursesForUser.length > 0 ? (
                    availableCoursesForUser.map(course => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="" disabled>
                      No hay cursos disponibles para asignar
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {availableCoursesForUser.length === 0 && (
                <p className="text-xs text-gray-500 mt-1">
                  Este usuario ya tiene todos los cursos disponibles asignados.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="duration-input">Tiempo de Acceso</Label>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <Input
                  id="duration-input"
                  type="number"
                  min={getMinValue(courseDurationUnit)}
                  max={getMaxValue(courseDurationUnit)}
                  value={courseDuration}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  placeholder={`Ej: ${courseDurationUnit === 'minutes' ? '60' : courseDurationUnit === 'days' ? '30' : '1'}`}
                  className="flex-1"
                />
                <Select value={courseDurationUnit} onValueChange={setCourseDurationUnit}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minutes">Minutos</SelectItem>
                    <SelectItem value="days">Días</SelectItem>
                    <SelectItem value="months">Meses</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {courseDurationUnit === 'minutes' 
                  ? 'Mínimo 1 minuto. Después de este tiempo, el usuario no podrá continuar el curso.'
                  : courseDurationUnit === 'days' 
                  ? 'Mínimo 1 día. Después de este tiempo, el usuario no podrá continuar el curso.'
                  : 'Mínimo 1 mes. Después de este tiempo, el usuario no podrá continuar el curso.'
                }
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                ⚠️ Dejar vacío para acceso ilimitado
              </p>
            </div>
            
            <Button 
              onClick={() => {
                console.log('🚀 Assign button clicked:', {
                  selectedCourse,
                  courseDuration,
                  courseDurationUnit,
                  hasSelectedCourse: !!selectedCourse,
                  hasAvailableCourses: availableCoursesForUser.length > 0
                });
                onAssignCourse();
              }} 
              className="w-full"
              disabled={!selectedCourse || availableCoursesForUser.length === 0}
            >
              Asignar Curso
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
