
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LMSLayout } from "@/components/LMSLayout";
import { Button } from "@/components/ui/button";
import { CreateCourseForm } from "@/components/course/CreateCourseForm";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCourseValidation } from "@/hooks/useCourseValidation";
import { CourseValidationDialog } from "@/components/course/CourseValidationDialog";

const CreateCourse = () => {
  const { profile, users, createCourse } = useSupabaseLMS();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showValidationDialog, setShowValidationDialog] = useState(false);
  const [pendingCourseData, setPendingCourseData] = useState<any>(null);

  // Crear un curso temporal para validación
  const tempCourse = pendingCourseData ? {
    id: 'temp',
    title: pendingCourseData.title || '',
    description: pendingCourseData.description || '',
    instructor: pendingCourseData.instructor || '',
    instructorName: pendingCourseData.instructorName || '',
    duration: pendingCourseData.duration || '1 días',
    category: pendingCourseData.category || '',
    coverImage: pendingCourseData.coverImage || '',
    published: pendingCourseData.published || false,
    passingGrade: pendingCourseData.passingGrade || 70,
    modules: [],
    students: [],
    createdAt: new Date()
  } : null;

  const { validationErrors, isValid } = useCourseValidation(tempCourse);

  const handleSubmit = async (courseData: any) => {
    // Validar campos básicos
    if (!courseData.title || !courseData.description) {
      setPendingCourseData(courseData);
      setShowValidationDialog(true);
      return;
    }

    const instructor = profile?.role === 'admin' && courseData.instructor 
      ? users.find(u => u.id === courseData.instructor)
      : profile;

    // Mapear datos del formulario al formato de Supabase
    const supabaseCourseData: any = {
      title: courseData.title,
      description: courseData.description,
      duration: courseData.duration,
      category: courseData.category,
      cover_image: courseData.coverImage,
      published: courseData.published,
      passing_grade: courseData.passingGrade,
    };

    // Si es admin y seleccionó instructor específico, usar ese instructor_id
    if (profile?.role === 'admin' && courseData.instructor) {
      supabaseCourseData.instructor_id = courseData.instructor;
    }

    try {
      const result = await createCourse(supabaseCourseData);
      
      if (result.error) {
        toast({
          title: "Error",
          description: "No se pudo crear el curso. Inténtalo de nuevo.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Curso creado exitosamente. Ahora puedes agregar módulos.",
      });

      // Navegar a la página de edición del curso para crear módulos
      navigate(`/courses/${result.data.id}/edit`, { state: { fromCreate: true } });
    } catch (error) {
      console.error('Error creating course:', error);
      toast({
        title: "Error",
        description: "No se pudo crear el curso. Inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleValidationDialogClose = () => {
    setShowValidationDialog(false);
    setPendingCourseData(null);
  };

  return (
    <>
      <LMSLayout title="Crear Curso">
        <div className="space-y-4 sm:space-y-6 animate-fade-in px-4 sm:px-0">
          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="outline" size="sm" onClick={() => navigate('/courses')} className="flex-shrink-0">
              <ArrowLeft className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Volver a Cursos</span>
              <span className="sm:hidden">Volver</span>
            </Button>
          </div>

          <div className="w-full">
            <CreateCourseForm
              onSubmit={handleSubmit}
              onCancel={() => navigate('/courses')}
              currentUser={profile}
              users={users}
            />
          </div>
        </div>
      </LMSLayout>

      <CourseValidationDialog
        isOpen={showValidationDialog}
        onClose={handleValidationDialogClose}
        errors={validationErrors}
      />
    </>
  );
};

export default CreateCourse;
