
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Plus, Trash2, Video, ChevronDown, ChevronUp, CheckCircle, Loader2 } from "lucide-react";
import { useState, useCallback } from "react";
import { LessonsList } from "./LessonsList";
import { ExamsList } from "./ExamsList";
import { LiveClassesList } from "./LiveClassesList";
import { useSupabaseModules } from "@/hooks/supabase/useSupabaseModules";
import { useSupabaseLessons } from "@/hooks/supabase/useSupabaseLessons";
import { useSupabaseExams } from "@/hooks/supabase/useSupabaseExams";
import { useSupabaseLiveClasses } from "@/hooks/supabase/useSupabaseLiveClasses";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";
import { useToast } from "@/hooks/use-toast";
import { parseLocalDate } from "@/hooks/utils/dateUtils";
import type { Course, Module } from "@/contexts/LMSContext";

interface ModuleCardProps {
  module: Module;
  courseData: Course;
  setCourseData: (data: Course) => void;
  editingLesson: string | null;
  setEditingLesson: (id: string | null) => void;
  editingExam: string | null;
  setEditingExam: (id: string | null) => void;
  editingLiveClass: string | null;
  setEditingLiveClass: (id: string | null) => void;
}

export const ModuleCard = ({
  module,
  courseData,
  setCourseData,
  editingLesson,
  setEditingLesson,
  editingExam,
  setEditingExam,
  editingLiveClass,
  setEditingLiveClass
}: ModuleCardProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [localTitle, setLocalTitle] = useState(module.title || '');
  const [localDescription, setLocalDescription] = useState(module.description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Loading states for content creation
  const [addingLesson, setAddingLesson] = useState(false);
  const [addingExam, setAddingExam] = useState(false);
  const [addingLiveClass, setAddingLiveClass] = useState(false);
  
  const { updateModule, deleteModule } = useSupabaseModules();
  const { createLesson } = useSupabaseLessons();
  const { createExam } = useSupabaseExams();
  const { createLiveClass } = useSupabaseLiveClasses();
  const { toast } = useToast();

  // Reduced debounced update delay to 1 second for better UX
  const { debouncedUpdate: debouncedModuleUpdate, updateNow } = useDebounceUpdate({
    delay: 1000, // Reduced from 2 seconds to 1 second
    onUpdate: useCallback(async (updates: Partial<Module>) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Debounced module update:', module.id, updates);
      }
      
      setIsSaving(true);
      
      // Crear objeto de actualización para Supabase
      const supabaseUpdates: any = {};
      if (updates.title !== undefined) supabaseUpdates.title = updates.title;
      if (updates.description !== undefined) supabaseUpdates.description = updates.description;
      if (updates.order !== undefined) supabaseUpdates.order_index = updates.order;
      
      try {
        // Actualizar en Supabase
        const result = await updateModule(module.id, supabaseUpdates);
        if (result.error) {
          console.error('Error updating module in Supabase:', result.error);
          toast({
            title: "Error",
            description: "No se pudo guardar el módulo",
            variant: "destructive",
          });
          return;
        }

        // Actualizar estado local
        const updatedModules = courseData.modules.map(mod =>
          mod.id === module.id ? { ...mod, ...updates } : mod
        );
        
        const updatedCourseData = {
          ...courseData,
          modules: updatedModules
        };
        
        if (process.env.NODE_ENV === 'development') {
          console.log('Module updated successfully');
        }
        setCourseData(updatedCourseData);
        
        // Show saved indicator
        setIsSaved(true);
        setTimeout(() => {
          setIsSaved(false);
        }, 2000);
        
        toast({
          title: "Guardado",
          description: "Módulo guardado exitosamente",
        });
      } catch (error) {
        console.error('Error saving module:', error);
        toast({
          title: "Error",
          description: "No se pudo guardar el módulo",
          variant: "destructive",
        });
      } finally {
        setIsSaving(false);
      }
    }, [module.id, courseData, setCourseData, updateModule, toast])
  });

  const handleTitleChange = useCallback((newTitle: string) => {
    setLocalTitle(newTitle);
    debouncedModuleUpdate({ title: newTitle });
  }, [debouncedModuleUpdate]);

  const handleDescriptionChange = useCallback((newDescription: string) => {
    setLocalDescription(newDescription);
    debouncedModuleUpdate({ description: newDescription });
  }, [debouncedModuleUpdate]);

  const handleImmediateSave = async () => {
    await updateNow({ 
      title: localTitle, 
      description: localDescription 
    });
  };

  const deleteModuleData = async (moduleId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este módulo?')) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Deleting module:', moduleId);
      }
      
      // Eliminar en Supabase
      const result = await deleteModule(moduleId);
      if (result.error) {
        console.error('Error deleting module in Supabase:', result.error);
        toast({
          title: "Error",
          description: "No se pudo eliminar el módulo",
          variant: "destructive",
        });
        return;
      }

      // Actualizar estado local
      const updatedModules = courseData.modules.filter(mod => mod.id !== moduleId);
      setCourseData({
        ...courseData,
        modules: updatedModules
      });
      
      toast({
        title: "Eliminado",
        description: "Módulo eliminado exitosamente",
      });
    }
  };

  const addLesson = async (moduleId: string) => {
    if (addingLesson) return; // Prevent duplicate requests
    
    setAddingLesson(true);
    try {
      const currentLessons = courseData.modules.find(m => m.id === moduleId)?.lessons || [];
      const orderIndex = currentLessons.length;

      const newLessonData = {
        title: 'Nueva Lección',
        description: 'Descripción de la nueva lección',
        type: 'text' as const,
        content: 'Contenido de la lección...',
        duration: '30 min',
        module_id: moduleId,
        order_index: orderIndex,
      };

      if (process.env.NODE_ENV === 'development') {
        console.log('Adding lesson to module:', moduleId, newLessonData);
      }
      
      // Crear en Supabase
      const result = await createLesson(newLessonData);
      if (result.error) {
        console.error('Error creating lesson in Supabase:', result.error);
        toast({
          title: "Error",
          description: "No se pudo crear la lección",
          variant: "destructive",
        });
        return;
      }

      if (result.data) {
        // Crear la nueva lección con el formato local e INMEDIATAMENTE actualizar el estado
        const newLesson = {
          id: result.data.id,
          title: newLessonData.title,
          description: newLessonData.description,
          type: newLessonData.type,
          content: newLessonData.content,
          duration: newLessonData.duration,
          order: newLessonData.order_index,
          videoUrl: '',
          imageUrl: '',
        };

        // Actualizar estado local INMEDIATAMENTE
        const updatedModules = courseData.modules.map(mod =>
          mod.id === moduleId 
            ? { ...mod, lessons: [...(mod.lessons || []), newLesson] }
            : mod
        );
        
        setCourseData({
          ...courseData,
          modules: updatedModules
        });

        toast({
          title: "Creado",
          description: "Lección creada exitosamente",
        });

        if (process.env.NODE_ENV === 'development') {
          console.log('Lesson created and local state updated immediately');
        }
      }
    } catch (error) {
      console.error('Error creating lesson:', error);
      toast({
        title: "Error",
        description: "No se pudo crear la lección",
        variant: "destructive",
      });
    } finally {
      setAddingLesson(false);
    }
  };

  const addExam = async (moduleId: string) => {
    if (addingExam) return; // Prevent duplicate requests
    
    setAddingExam(true);
    try {
      const currentExams = courseData.modules.find(m => m.id === moduleId)?.exams || [];
      const orderIndex = currentExams.length;

      const newExamData = {
        title: 'Nuevo Examen',
        description: 'Descripción del examen',
        duration: '30 min',
        module_id: moduleId,
        order_index: orderIndex,
        max_attempts: 2,
      };

      if (process.env.NODE_ENV === 'development') {
        console.log('Adding exam to module:', moduleId, newExamData);
      }
      
      // Crear en Supabase
      const result = await createExam(newExamData);
      if (result.error) {
        console.error('Error creating exam in Supabase:', result.error);
        toast({
          title: "Error",
          description: "No se pudo crear el examen",
          variant: "destructive",
        });
        return;
      }

      if (result.data) {
        // Crear el nuevo examen con el formato local
        const newExam = {
          id: result.data.id,
          title: newExamData.title,
          description: newExamData.description,
          questions: [], // Los exámenes nuevos no tienen preguntas inicialmente
          duration: newExamData.duration,
          order: newExamData.order_index,
          maxAttempts: newExamData.max_attempts,
        };

        // Actualizar estado local inmediatamente
        const updatedModules = courseData.modules.map(mod =>
          mod.id === moduleId 
            ? { ...mod, exams: [...(mod.exams || []), newExam] }
            : mod
        );
        
        setCourseData({
          ...courseData,
          modules: updatedModules
        });

        toast({
          title: "Creado",
          description: "Examen creado exitosamente",
        });

        if (process.env.NODE_ENV === 'development') {
          console.log('Exam created and local state updated successfully');
        }
      }
    } catch (error) {
      console.error('Error creating exam:', error);
      toast({
        title: "Error",
        description: "No se pudo crear el examen",
        variant: "destructive",
      });
    } finally {
      setAddingExam(false);
    }
  };

  const addLiveClass = async (moduleId: string) => {
    if (addingLiveClass) return; // Prevent duplicate requests
    
    setAddingLiveClass(true);
    try {
      const currentLiveClasses = courseData.modules.find(m => m.id === moduleId)?.liveClasses || [];
      const orderIndex = currentLiveClasses.length;

      const newLiveClassData = {
        title: 'Nueva Clase en Vivo',
        description: 'Descripción de la clase en vivo',
        module_id: moduleId,
        course_id: courseData.id,
        scheduled_date: new Date().toISOString().split('T')[0],
        scheduled_time: '10:00',
        platform: 'zoom' as const,
        meeting_link: '',
        notes: '',
        order_index: orderIndex,
      };

      if (process.env.NODE_ENV === 'development') {
        console.log('Adding live class to module:', moduleId, newLiveClassData);
      }
      
      // Crear en Supabase
      const result = await createLiveClass(newLiveClassData);
      if (result.error) {
        console.error('Error creating live class in Supabase:', result.error);
        toast({
          title: "Error",
          description: "No se pudo crear la clase en vivo",
          variant: "destructive",
        });
        return;
      }

      if (result.data) {
        // Crear la nueva clase en vivo con el formato local
        const newLiveClass = {
          id: result.data.id,
          title: newLiveClassData.title,
          description: newLiveClassData.description,
          moduleId: newLiveClassData.module_id,
          courseId: newLiveClassData.course_id,
          scheduledDate: parseLocalDate(newLiveClassData.scheduled_date),
          scheduledTime: newLiveClassData.scheduled_time,
          platform: newLiveClassData.platform,
          meetingLink: newLiveClassData.meeting_link,
          notes: newLiveClassData.notes,
          order: newLiveClassData.order_index,
          customPlatformName: '',
        };

        // Actualizar estado local inmediatamente
        const updatedModules = courseData.modules.map(mod =>
          mod.id === moduleId 
            ? { ...mod, liveClasses: [...(mod.liveClasses || []), newLiveClass] }
            : mod
        );
        
        setCourseData({
          ...courseData,
          modules: updatedModules
        });

        toast({
          title: "Creado",
          description: "Clase en vivo creada exitosamente",
        });

        if (process.env.NODE_ENV === 'development') {
          console.log('Live class created and local state updated successfully');
        }
      }
    } catch (error) {
      console.error('Error creating live class:', error);
      toast({
        title: "Error",
        description: "No se pudo crear la clase en vivo",
        variant: "destructive",
      });
    } finally {
      setAddingLiveClass(false);
    }
  };

  return (
    <Card>
      <Collapsible open={!isCollapsed} onOpenChange={(open) => setIsCollapsed(!open)}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex-1 space-y-2">
              <Input
                value={localTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="text-lg font-semibold border-none p-0 h-auto focus:ring-2 focus:ring-blue-500"
                placeholder="Título del módulo"
              />
              <Textarea
                value={localDescription}
                onChange={(e) => handleDescriptionChange(e.target.value)}
                placeholder="Descripción del módulo"
                className="border-none p-0 resize-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
            </div>
            <div className="flex items-center gap-2 ml-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleImmediateSave}
                disabled={isSaving}
                className="relative"
              >
                {isSaved ? (
                  <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                ) : null}
                {isSaving ? 'Guardando...' : isSaved ? 'Guardado' : 'Guardar'}
              </Button>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  {isCollapsed ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteModuleData(module.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CollapsibleContent>
          <CardContent className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => addLesson(module.id)}
                disabled={addingLesson}
              >
                {addingLesson ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creando...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Lección
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => addExam(module.id)}
                disabled={addingExam}
              >
                {addingExam ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creando...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Examen
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => addLiveClass(module.id)}
                className="border-purple-200 text-purple-700 hover:bg-purple-50"
                disabled={addingLiveClass}
              >
                {addingLiveClass ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creando...
                  </>
                ) : (
                  <>
                    <Video className="h-4 w-4 mr-2" />
                    Agregar Clase en Vivo
                  </>
                )}
              </Button>
            </div>

            <LessonsList
              module={module}
              courseData={courseData}
              setCourseData={setCourseData}
              editingLesson={editingLesson}
              setEditingLesson={setEditingLesson}
            />

            <ExamsList
              module={module}
              courseData={courseData}
              setCourseData={setCourseData}
              editingExam={editingExam}
              setEditingExam={setEditingExam}
            />

            <LiveClassesList
              module={module}
              courseData={courseData}
              setCourseData={setCourseData}
              editingLiveClass={editingLiveClass}
              setEditingLiveClass={setEditingLiveClass}
            />
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};
