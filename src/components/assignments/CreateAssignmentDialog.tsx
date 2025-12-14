
import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Clock, User, BookOpen, Plus, Target, Search, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { User as UserType, Course } from "@/contexts/types";

interface CreateAssignmentDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  newAssignment: {
    studentId: string;
    courseId: string;
    duration: string;
    durationUnit: string;
    expiresAt?: Date;
  };
  setNewAssignment: (assignment: any) => void;
  students: UserType[];
  publishedCourses: Course[];
  onCreateAssignment: () => void;
}

export const CreateAssignmentDialog = ({
  isOpen,
  setIsOpen,
  newAssignment,
  setNewAssignment,
  students,
  publishedCourses,
  onCreateAssignment,
}: CreateAssignmentDialogProps) => {
  const { toast } = useToast();
  const [studentSearch, setStudentSearch] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false);
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setNewAssignment({
        studentId: '',
        courseId: '',
        duration: '30',
        durationUnit: 'days',
        expiresAt: undefined,
      });
      setStudentSearch('');
      setCourseSearch('');
      setStudentDropdownOpen(false);
      setCourseDropdownOpen(false);
    }
  }, [isOpen, setNewAssignment]);

  // Filter students based on search term
  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return students;
    const searchLower = studentSearch.toLowerCase();
    return students.filter(student => 
      student.name.toLowerCase().includes(searchLower) ||
      student.email.toLowerCase().includes(searchLower)
    );
  }, [students, studentSearch]);

  // Filter courses based on search term
  const filteredCourses = useMemo(() => {
    if (!courseSearch.trim()) return publishedCourses;
    const searchLower = courseSearch.toLowerCase();
    return publishedCourses.filter(course => 
      course.title.toLowerCase().includes(searchLower) ||
      (course.instructorName && course.instructorName.toLowerCase().includes(searchLower))
    );
  }, [publishedCourses, courseSearch]);

  const handleSubmit = () => {
    if (!newAssignment.studentId || !newAssignment.courseId) {
      toast({
        title: "Error",
        description: "Por favor selecciona un estudiante y un curso",
        variant: "destructive",
      });
      return;
    }

    onCreateAssignment();
  };

  const selectedStudent = students.find(s => s.id === newAssignment.studentId);
  const selectedCourse = publishedCourses.find(c => c.id === newAssignment.courseId);

  const handleStudentSelect = (studentId: string) => {
    setNewAssignment({ ...newAssignment, studentId });
    setStudentDropdownOpen(false);
    setStudentSearch('');
  };

  const handleCourseSelect = (courseId: string) => {
    setNewAssignment({ ...newAssignment, courseId });
    setCourseDropdownOpen(false);
    setCourseSearch('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pb-6">
          <DialogTitle className="text-xl font-bold text-center">
            Nueva Asignación
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Student Selection with Search */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-md">
                <User className="h-3.5 w-3.5 text-white" />
              </div>
              Estudiante
            </Label>
            
            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setStudentDropdownOpen(!studentDropdownOpen)}
                className="w-full h-12 justify-between"
              >
                {selectedStudent ? (
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="font-semibold">{selectedStudent.name}</span>
                    <span className="text-xs opacity-70">{selectedStudent.email}</span>
                  </div>
                ) : (
                  "Selecciona un estudiante..."
                )}
                <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
              
              {studentDropdownOpen && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-64 overflow-hidden">
                  <div className="p-2 border-b border-gray-100">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Buscar estudiante..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="pl-8 h-8"
                        autoFocus
                      />
                      {studentSearch && (
                        <button
                          onClick={() => setStudentSearch('')}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2"
                        >
                          <X className="h-4 w-4 text-gray-400" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((student) => (
                        <button
                          key={student.id}
                          onClick={() => handleStudentSelect(student.id)}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 flex flex-col"
                        >
                          <span className="font-semibold text-sm">{student.name}</span>
                          <span className="text-xs text-gray-500">{student.email}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        No se encontraron estudiantes
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Course Selection with Search */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-r from-green-500 to-teal-500 rounded-md">
                <BookOpen className="h-3.5 w-3.5 text-white" />
              </div>
              Curso
            </Label>
            
            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setCourseDropdownOpen(!courseDropdownOpen)}
                className="w-full h-12 justify-between"
              >
                {selectedCourse ? (
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="font-semibold">{selectedCourse.title}</span>
                    <span className="text-xs opacity-70">{selectedCourse.instructorName}</span>
                  </div>
                ) : (
                  "Selecciona un curso..."
                )}
                <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
              
              {courseDropdownOpen && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-64 overflow-hidden">
                  <div className="p-2 border-b border-gray-100">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Buscar curso..."
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        className="pl-8 h-8"
                        autoFocus
                      />
                      {courseSearch && (
                        <button
                          onClick={() => setCourseSearch('')}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2"
                        >
                          <X className="h-4 w-4 text-gray-400" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {filteredCourses.length > 0 ? (
                      filteredCourses.map((course) => (
                        <button
                          key={course.id}
                          onClick={() => handleCourseSelect(course.id)}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 flex flex-col"
                        >
                          <span className="font-semibold text-sm">{course.title}</span>
                          <span className="text-xs text-gray-500">{course.instructorName}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        No se encontraron cursos
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Duration Settings */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-r from-orange-500 to-red-500 rounded-md">
                <Clock className="h-3.5 w-3.5 text-white" />
              </div>
              Duración
            </Label>
            
            <div className="grid grid-cols-2 gap-4">
              <Input
                type="number"
                min="1"
                value={newAssignment.duration}
                onChange={(e) => setNewAssignment({ ...newAssignment, duration: e.target.value })}
                placeholder="30"
                className="h-12"
              />
              <Select value={newAssignment.durationUnit} onValueChange={(value) => setNewAssignment({ ...newAssignment, durationUnit: value })}>
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="minutes">Minutos</SelectItem>
                  <SelectItem value="days">Días</SelectItem>
                  <SelectItem value="months">Meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Summary Card */}
          {selectedStudent && selectedCourse && (
            <div className="p-4 bg-muted rounded-lg border">
              <div className="flex items-center gap-2 mb-3">
                <Target className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Resumen de Asignación</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Estudiante:</span>
                  <span className="font-semibold">{selectedStudent.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Curso:</span>
                  <span className="font-semibold">{selectedCourse.title}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Duración:</span>
                  <span className="font-semibold">{newAssignment.duration} {newAssignment.durationUnit}</span>
                </div>
              </div>
            </div>
          )}

          <Separator className="my-4" />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsOpen(false)} className="h-11 px-6">
              Cancelar
            </Button>
            <Button onClick={handleSubmit} className="h-11 px-6">
              <Plus className="mr-2 h-4 w-4" />
              Asignar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
