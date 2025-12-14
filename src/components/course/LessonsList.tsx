import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Edit, Save, Trash2, CheckCircle } from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import { normalizeUrl } from "@/lib/urlUtils";
import { useSupabaseLessons } from "@/hooks/supabase/useSupabaseLessons";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";
import { scrollToElement } from "@/utils/scrollUtils";
import type { Course, Module, Lesson } from "@/contexts/LMSContext";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface LessonsListProps {
  module: Module;
  courseData: Course;
  setCourseData: (data: Course) => void;
  editingLesson: string | null;
  setEditingLesson: (id: string | null) => void;
}

export const LessonsList = ({
  module,
  courseData,
  setCourseData,
  editingLesson,
  setEditingLesson
}: LessonsListProps) => {
  const { updateLesson, deleteLesson } = useSupabaseLessons();
  const { toast } = useToast();
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});
  const [savedStates, setSavedStates] = useState<Record<string, boolean>>({});

  // Update lesson data locally and handle debounced save to Supabase
  const updateLessonData = async (moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Updating lesson data (local):', lessonId, updates);
    }
    
    // Update local state immediately for better UX
    setCourseData({
      ...courseData,
      modules: courseData.modules.map(mod =>
        mod.id === moduleId 
          ? {
              ...mod,
              lessons: mod.lessons.map(lesson =>
                lesson.id === lessonId ? { ...lesson, ...updates } : lesson
              )
            }
          : mod
      )
    });
  };

  // Reduced debounced update hook for Supabase saves - from 3 seconds to 1 second
  const { debouncedUpdate, updateNow, isTyping } = useDebounceUpdate({
    delay: 1000, // Reduced from 3 seconds to 1 second
    onUpdate: async (data: { moduleId: string; lessonId: string; updates: Partial<Lesson> }) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Debounced lesson update to Supabase:', data);
      }
      
      setSavingStates(prev => ({ ...prev, [data.lessonId]: true }));
      
      try {
        // Prepare updates for Supabase format
        const supabaseUpdates: any = {};
        if (data.updates.title !== undefined) supabaseUpdates.title = data.updates.title;
        if (data.updates.description !== undefined) supabaseUpdates.description = data.updates.description;
        if (data.updates.type !== undefined) supabaseUpdates.type = data.updates.type;
        if (data.updates.content !== undefined) supabaseUpdates.content = data.updates.content;
        if (data.updates.duration !== undefined) supabaseUpdates.duration = data.updates.duration;
        if (data.updates.videoUrl !== undefined) supabaseUpdates.video_url = data.updates.videoUrl;
        if (data.updates.imageUrl !== undefined) supabaseUpdates.image_url = data.updates.imageUrl;

        // Update in Supabase
        const result = await updateLesson(data.lessonId, supabaseUpdates);
        if (result.error) {
          console.error('Error updating lesson in Supabase:', result.error);
          toast({
            title: "Error",
            description: "No se pudo guardar la lección",
            variant: "destructive",
          });
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.log('Lesson saved successfully to Supabase');
          }
          // Show saved indicator
          setSavedStates(prev => ({ ...prev, [data.lessonId]: true }));
          setTimeout(() => {
            setSavedStates(prev => ({ ...prev, [data.lessonId]: false }));
          }, 2000);
        }
      } catch (error) {
        console.error('Error saving lesson:', error);
        toast({
          title: "Error",
          description: "No se pudo guardar la lección",
          variant: "destructive",
        });
      } finally {
        setSavingStates(prev => ({ ...prev, [data.lessonId]: false }));
      }
    },
    enableTypingDetection: true
  });

  const handleLessonUpdate = (moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
    // Update local state immediately
    updateLessonData(moduleId, lessonId, updates);
    
    // Schedule debounced save to Supabase
    debouncedUpdate({ moduleId, lessonId, updates });
  };

  const handleImmediateSave = async (moduleId: string, lessonId: string) => {
    // Get current lesson data for immediate save
    const currentLesson = module.lessons.find(l => l.id === lessonId);
    if (!currentLesson) return;

    setSavingStates(prev => ({ ...prev, [lessonId]: true }));

    try {
      await updateNow({ 
        moduleId, 
        lessonId, 
        updates: {
          title: currentLesson.title,
          description: currentLesson.description,
          type: currentLesson.type,
          content: currentLesson.content,
          duration: currentLesson.duration,
          videoUrl: currentLesson.videoUrl,
          imageUrl: currentLesson.imageUrl
        }
      });

      toast({
        title: "Guardado",
        description: "Lección guardada exitosamente",
      });

      // Show saved indicator
      setSavedStates(prev => ({ ...prev, [lessonId]: true }));
      setTimeout(() => {
        setSavedStates(prev => ({ ...prev, [lessonId]: false }));
      }, 2000);

      // Close editor and scroll to lesson
      setEditingLesson(null);
      scrollToElement(`lesson-${lessonId}`);
    } catch (error) {
      console.error('Error saving lesson:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar la lección",
        variant: "destructive",
      });
    } finally {
      setSavingStates(prev => ({ ...prev, [lessonId]: false }));
    }
  };

  const deleteLessonData = async (moduleId: string, lessonId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta lección?')) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Deleting lesson from Supabase:', lessonId);
      }
      
      try {
        // Delete from Supabase
        const result = await deleteLesson(lessonId);
        if (result.error) {
          console.error('Error deleting lesson from Supabase:', result.error);
          toast({
            title: "Error",
            description: "No se pudo eliminar la lección",
            variant: "destructive",
          });
          return;
        }

        // Update local state
        setCourseData({
          ...courseData,
          modules: courseData.modules.map(mod =>
            mod.id === moduleId 
              ? {
                  ...mod,
                  lessons: mod.lessons.filter(lesson => lesson.id !== lessonId)
                }
              : mod
          )
        });

        toast({
          title: "Eliminado",
          description: "Lección eliminada exitosamente",
        });
      } catch (error) {
        console.error('Error deleting lesson:', error);
        toast({
          title: "Error",
          description: "No se pudo eliminar la lección",
          variant: "destructive",
        });
      }
    }
  };

  const handleVideoUrlChange = (moduleId: string, lessonId: string, url: string) => {
    const normalizedUrl = url ? normalizeUrl(url) : url;
    handleLessonUpdate(moduleId, lessonId, { videoUrl: normalizedUrl });
  };

  const handleImageUrlChange = (moduleId: string, lessonId: string, url: string) => {
    const normalizedUrl = url ? normalizeUrl(url) : url;
    handleLessonUpdate(moduleId, lessonId, { imageUrl: normalizedUrl });
  };

  // New function to handle opening lesson for editing with automatic scroll
  const handleEditLesson = (lessonId: string) => {
    setEditingLesson(lessonId);
    // Add automatic scroll to the lesson when opening for editing
    scrollToElement(`lesson-${lessonId}`, 80);
  };

  if (module.lessons.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm text-gray-700">Lecciones</h4>
      {module.lessons.map((lesson) => (
        <Card key={lesson.id} id={`lesson-${lesson.id}`} className="p-4 transition-all duration-200">
          {editingLesson === lesson.id ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Título</Label>
                  <Input
                    value={lesson.title}
                    onChange={(e) => handleLessonUpdate(module.id, lesson.id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Duración</Label>
                  <Input
                    value={lesson.duration}
                    onChange={(e) => handleLessonUpdate(module.id, lesson.id, { duration: e.target.value })}
                  />
                </div>
              </div>
              
              <div>
                <Label>Descripción</Label>
                <Textarea
                  value={lesson.description}
                  onChange={(e) => handleLessonUpdate(module.id, lesson.id, { description: e.target.value })}
                />
              </div>

              <div>
                <Label>Tipo</Label>
                <Select 
                  value={lesson.type} 
                  onValueChange={(value: 'text' | 'image' | 'video') => 
                    handleLessonUpdate(module.id, lesson.id, { type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Texto</SelectItem>
                    <SelectItem value="image">Imagen</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {lesson.type === 'text' && (
                <div>
                  <Label>Contenido</Label>
                  <RichTextEditor
                    value={lesson.content}
                    onChange={(content) => handleLessonUpdate(module.id, lesson.id, { content })}
                    rows={8}
                  />
                </div>
              )}

              {lesson.type === 'video' && (
                <div>
                  <Label>URL del Video</Label>
                  <Input
                    value={lesson.videoUrl || ''}
                    onChange={(e) => handleVideoUrlChange(module.id, lesson.id, e.target.value)}
                    placeholder="https://youtube.com/watch?v=... o youtube.com/watch?v=..."
                  />
                </div>
              )}

              {lesson.type === 'image' && (
                <div>
                  <Label>URL de la Imagen</Label>
                  <Input
                    value={lesson.imageUrl || ''}
                    onChange={(e) => handleImageUrlChange(module.id, lesson.id, e.target.value)}
                    placeholder="https://ejemplo.com/imagen.jpg o ejemplo.com/imagen.jpg"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleImmediateSave(module.id, lesson.id)}
                    size="sm"
                    disabled={savingStates[lesson.id]}
                    className="relative"
                  >
                    {savedStates[lesson.id] ? (
                      <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    {savingStates[lesson.id] ? 'Guardando...' : savedStates[lesson.id] ? 'Guardado' : 'Guardar'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setEditingLesson(null)}
                    size="sm"
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      deleteLessonData(module.id, lesson.id);
                      setEditingLesson(null);
                    }}
                    size="sm"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  {isTyping && (
                    <div className="text-xs text-amber-600">
                      Autoguardado en 1s...
                    </div>
                  )}
                  {savingStates[lesson.id] && (
                    <div className="text-xs text-blue-600">
                      Guardando...
                    </div>
                  )}
                  {savedStates[lesson.id] && (
                    <div className="text-xs text-green-600 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Guardado
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Badge variant="outline">{lesson.type}</Badge>
              <span className="flex-1 text-sm">{lesson.title}</span>
              <span className="text-xs text-gray-500">{lesson.duration}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleEditLesson(lesson.id)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};
