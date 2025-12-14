
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { ModuleCard } from "./ModuleCard";
import { ContentModulesInfoModal } from "./ContentModulesInfoModal";
import { useSupabaseModules } from "@/hooks/supabase/useSupabaseModules";
import type { Course } from "@/contexts/LMSContext";

interface CourseContentTabProps {
  courseData: Course;
  setCourseData: (data: Course) => void;
  editingLesson: string | null;
  setEditingLesson: (id: string | null) => void;
  editingExam: string | null;
  setEditingExam: (id: string | null) => void;
  editingLiveClass: string | null;
  setEditingLiveClass: (id: string | null) => void;
}

export const CourseContentTab = ({
  courseData,
  setCourseData,
  editingLesson,
  setEditingLesson,
  editingExam,
  setEditingExam,
  editingLiveClass,
  setEditingLiveClass
}: CourseContentTabProps) => {
  const { createModule } = useSupabaseModules();
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [addingModule, setAddingModule] = useState(false);

  // Mostrar el modal cuando el componente se monta por primera vez
  useEffect(() => {
    // Usar un pequeño delay para asegurar que el componente esté completamente montado
    const timer = setTimeout(() => {
      setShowInfoModal(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  const addModule = async () => {
    if (addingModule) return; // Prevent duplicate requests
    
    setAddingModule(true);
    try {
      const orderIndex = courseData.modules.length;
      
      const newModuleData = {
        title: 'Nuevo Módulo',
        description: '',
        course_id: courseData.id,
        order_index: orderIndex,
      };

      console.log('Creating module:', newModuleData);
      
      // Crear en Supabase
      const result = await createModule(newModuleData);
      if (result.error) {
        console.error('Error creating module in Supabase:', result.error);
        return;
      }

      // Actualizar estado local
      const newModule = {
        id: result.data.id,
        title: result.data.title,
        description: result.data.description,
        lessons: [],
        exams: [],
        liveClasses: [],
        order: result.data.order_index,
      };

      setCourseData({
        ...courseData,
        modules: [...courseData.modules, newModule]
      });
    } finally {
      setAddingModule(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Módulos del Curso</h3>
          <Button onClick={addModule} disabled={addingModule}>
            {addingModule ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creando...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Agregar Módulo
              </>
            )}
          </Button>
        </div>

        <div className="space-y-4">
          {courseData.modules.map((module) => (
            <ModuleCard
              key={module.id}
              module={module}
              courseData={courseData}
              setCourseData={setCourseData}
              editingLesson={editingLesson}
              setEditingLesson={setEditingLesson}
              editingExam={editingExam}
              setEditingExam={setEditingExam}
              editingLiveClass={editingLiveClass}
              setEditingLiveClass={setEditingLiveClass}
            />
          ))}
        </div>

        {courseData.modules.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>No hay módulos en este curso aún.</p>
            <Button onClick={addModule} className="mt-4">
              Crear Primer Módulo
            </Button>
          </div>
        )}
      </div>

      <ContentModulesInfoModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
      />
    </>
  );
};
