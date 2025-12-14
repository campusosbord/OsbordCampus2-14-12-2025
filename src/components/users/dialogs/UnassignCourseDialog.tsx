
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Course } from "@/contexts/types";

interface UnassignCourseDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  unassigningUser: User | null;
  selectedUnassignCourse: string;
  setSelectedUnassignCourse: (courseId: string) => void;
  getUserEnrolledCourses: (user: User) => Course[];
  onUnassignCourse: () => void;
}

export const UnassignCourseDialog = ({
  isOpen,
  setIsOpen,
  unassigningUser,
  selectedUnassignCourse,
  setSelectedUnassignCourse,
  getUserEnrolledCourses,
  onUnassignCourse
}: UnassignCourseDialogProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cancelar Asignación de Curso</DialogTitle>
        </DialogHeader>
        {unassigningUser && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-2">
                Cancelar asignación de curso para: <span className="font-medium">{unassigningUser.name}</span>
              </p>
            </div>
            
            <div>
              <Label htmlFor="unassign-course-select">Seleccionar Curso</Label>
              <Select value={selectedUnassignCourse} onValueChange={setSelectedUnassignCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un curso" />
                </SelectTrigger>
                <SelectContent>
                  {getUserEnrolledCourses(unassigningUser).map(course => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
              <p className="text-sm text-yellow-800">
                ⚠️ Esta acción <strong>cancelará la asignación</strong> del usuario al curso y eliminará su progreso activo, pero <strong>preservará su historial de completaciones</strong> si ya completó el curso anteriormente.
              </p>
              <p className="text-xs text-yellow-700 mt-2">
                Para reiniciar completamente el progreso (incluyendo completaciones), elimine la asignación y luego vuelva a asignar el curso.
              </p>
            </div>
            
            <Button onClick={onUnassignCourse} className="w-full" variant="destructive">
              Cancelar Asignación (Preservar Historial)
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
