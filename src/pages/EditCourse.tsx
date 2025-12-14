import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { LMSLayout } from "@/components/LMSLayout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { ArrowLeft, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCourseValidation } from "@/hooks/useCourseValidation";
import { useOptimizedAutoSave } from "@/hooks/useOptimizedAutoSave";
import { CourseValidationDialog } from "@/components/course/CourseValidationDialog";
import { CourseInfoForm } from "@/components/course/CourseInfoForm";
import { CourseContentTab } from "@/components/course/CourseContentTab";
import { EmptyExamCleaner } from "@/components/course/EmptyExamCleaner";
import { parseLocalDate } from "@/hooks/utils/dateUtils";
import { RichTextEditorMegaFast } from "@/components/course/RichTextEditorMegaFast";
import { AutoStructureTab } from "@/components/course/AutoStructureTab";

const EditCourse = () => {
  const { id } = useParams();
  const location = useLocation();
  const { profile, users, courses, updateCourse, refetchCourses } = useSupabaseLMS();
  const { toast } = useToast();
  const navigate = useNavigate();

  const course = courses.find(c => c.id === id);
  const [courseData, setCourseData] = useState<any>(null);
  const [editingLesson, setEditingLesson] = useState<string | null>(null);
  const [editingExam, setEditingExam] = useState<string | null>(null);
  const [editingLiveClass, setEditingLiveClass] = useState<string | null>(null);
  const [showValidationDialog, setShowValidationDialog] = useState(false);
  const [isUserChange, setIsUserChange] = useState(false);
  const [isManualSaving, setIsManualSaving] = useState(false);

  const isNewCourse = location.state?.fromCreate;
  const [activeTab, setActiveTab] = useState(isNewCourse ? "content" : "info");

  const isUpdatingFromSupabaseRef = useRef(false);
  const isModuleContentChangeRef = useRef(false);

  const mapSupabaseCourseToLocal = (supabaseCourse: any) => {
    if (!supabaseCourse) {
      console.log('No supabase course provided');
      return null;
    }

    console.log('Mapping Supabase course to local format:', supabaseCourse);

    const mappedModules = (supabaseCourse.modules || []).map((module: any) => {
      console.log('Mapping module:', module);

      const mappedLessons = (module.lessons || []).map((lesson: any) => ({
        id: lesson.id,
        title: lesson.title || '',
        description: lesson.description || '',
        type: lesson.type || 'text',
        content: lesson.content || '',
        duration: lesson.duration || '30 min',
        order: lesson.order_index || 0,
        videoUrl: lesson.video_url || '',
        imageUrl: lesson.image_url || '',
      }));
      // Ensure lessons are always ordered by order_index
      mappedLessons.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

      const mappedExams = (module.exams || []).map((exam: any) => ({
        id: exam.id,
        title: exam.title || '',
        description: exam.description || '',
        questions: (exam.questions || []).map((question: any) => ({
          id: question.id,
          question: question.question || '',
          type: question.type || 'multiple_choice',
          options: question.options || [],
          correctAnswer: question.correct_answer || '',
          points: question.points || 1,
          order: question.order_index || 0,
        })),
        duration: exam.duration || '30 min',
        order: exam.order_index || 0,
        maxAttempts: exam.max_attempts || 2,
      }));
      // Ensure exams and their questions are ordered by order_index
      mappedExams.forEach((ex: any) => ex.questions.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)));
      mappedExams.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

      const mappedLiveClasses = (module.live_classes || []).map((liveClass: any) => ({
        id: liveClass.id,
        title: liveClass.title || '',
        description: liveClass.description || '',
        moduleId: liveClass.module_id,
        courseId: liveClass.course_id,
        scheduledDate: parseLocalDate(liveClass.scheduled_date),
        scheduledTime: liveClass.scheduled_time || '10:00',
        platform: liveClass.platform || 'zoom',
        meetingLink: liveClass.meeting_link || '',
        notes: liveClass.notes || '',
        order: liveClass.order_index || 0,
        customPlatformName: liveClass.custom_platform_name || '',
      }));
      // Ensure live classes are ordered by order_index
      mappedLiveClasses.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

      return {
        id: module.id,
        title: module.title || '',
        description: module.description || '',
        lessons: mappedLessons,
        exams: mappedExams,
        liveClasses: mappedLiveClasses,
        order: module.order_index || 0,
      };
    });

    const mappedCourse = {
      id: supabaseCourse.id,
      title: supabaseCourse.title || '',
      description: supabaseCourse.description || '',
      instructor: supabaseCourse.instructor_id || '',
      instructorName: supabaseCourse.instructor?.name || '',
      duration: supabaseCourse.duration || '1 días',
      category: supabaseCourse.category || '',
      coverImage: supabaseCourse.cover_image || '',
      published: supabaseCourse.published || false,
      passingGrade: supabaseCourse.passing_grade || 70,
      modules: mappedModules,
      students: [],
      createdAt: new Date(supabaseCourse.created_at),
    };

    console.log('Mapped course with modules:', mappedCourse);
    return mappedCourse;
  };

  const mapLocalCourseToSupabase = (localCourse: any) => {
    return {
      title: localCourse.title,
      description: localCourse.description,
      duration: localCourse.duration,
      category: localCourse.category,
      cover_image: localCourse.coverImage,
      published: localCourse.published,
      passing_grade: localCourse.passingGrade,
    };
  };

  // Use validation hook with detailed error message capability
  const { validationErrors, isValid, hasExamErrors, getDetailedErrorMessage } = useCourseValidation(courseData);

  const courseInfoData = courseData ? {
    title: courseData.title,
    description: courseData.description,
    duration: courseData.duration,
    category: courseData.category,
    coverImage: courseData.coverImage,
    published: courseData.published,
    passingGrade: courseData.passingGrade,
  } : null;

  const {
    saveNow,
    autoSaveStatus,
    getStatusMessage,
    getStatusColor,
    hasUnsavedChanges
  } = useOptimizedAutoSave({
    data: courseInfoData,
    onSave: useCallback(async (dataToSave: any) => {
      if (!id) return;

      if (process.env.NODE_ENV === 'development') {
        console.log('Auto-guardando curso...');
      }
      const supabaseData = mapLocalCourseToSupabase({ ...courseData, ...dataToSave });

      isUpdatingFromSupabaseRef.current = true;
      await updateCourse(id, supabaseData);

      setTimeout(() => {
        isUpdatingFromSupabaseRef.current = false;
      }, 100);

    }, [id, courseData, updateCourse]),
    delay: 100,
    enabled: isUserChange && !isModuleContentChangeRef.current,
    isValid: isValid && !hasExamErrors
  });

  useEffect(() => {
    console.log('Course effect triggered. Course:', course);
    if (course && !isUpdatingFromSupabaseRef.current) {
      isUpdatingFromSupabaseRef.current = true;
      const mappedCourse = mapSupabaseCourseToLocal(course);
      console.log('Setting mapped course data:', mappedCourse);
      setCourseData(mappedCourse);
      setIsUserChange(false);

      setTimeout(() => {
        isUpdatingFromSupabaseRef.current = false;
      }, 100);
    }
  }, [course]);

  // Enhanced manual save function with detailed validation messages
  const handleManualSave = async () => {
    if (!courseData || !id) {
      toast({
        title: "Error",
        description: "No hay datos del curso para guardar.",
        variant: "destructive",
      });
      return;
    }

    if (!isValid) {
      const detailedMessage = getDetailedErrorMessage();

      // Show specific error message in toast
      const firstLine = detailedMessage.split('\n')[1]; // Get first specific error
      toast({
        title: "No se puede guardar el curso",
        description: firstLine || "Hay errores que deben corregirse antes de guardar.",
        variant: "destructive",
      });

      // Also show the validation dialog for full details
      setShowValidationDialog(true);
      return;
    }

    setIsManualSaving(true);

    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('Iniciando guardado manual...');
      }

      await saveNow();

      toast({
        title: "Éxito",
        description: "Curso guardado exitosamente",
      });

    } catch (error) {
      console.error('Error saving course:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar el curso. Intenta de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsManualSaving(false);
    }
  };

  const handleCourseDataChange = useCallback((newData: any, isModuleChange = false) => {
    if (!isUpdatingFromSupabaseRef.current) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Cambio de datos iniciado por usuario', isModuleChange ? '(cambio de módulo)' : '(cambio de curso)');
      }
      setIsUserChange(true);
      if (isModuleChange) {
        isModuleContentChangeRef.current = true;
      }
    }
    setCourseData(newData);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setShowValidationDialog(true);
      return;
    }
    await handleManualSave();
    navigate('/courses');
  };

  if (!course || !courseData) {
    if (process.env.NODE_ENV === 'development') {
      console.log('Curso o datos del curso no disponibles. Curso:', course, 'Datos del curso:', courseData);
    }
    return (
      <LMSLayout title="Curso no encontrado">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Curso no encontrado</h3>
          <Button onClick={() => navigate('/courses')}>Volver a Cursos</Button>
        </div>
      </LMSLayout>
    );
  }

  const pageTitle = `Editar: ${courseData.title}`;

  if (process.env.NODE_ENV === 'development') {
    console.log('Renderizando EditCourse con datos del curso:', courseData);
  }

  return (
    <>
      <LMSLayout title={pageTitle}>
        <div className="space-y-6 animate-fade-in">
          {/* Empty Exam Cleaner - Mostrar solo si hay exámenes vacíos */}
          <EmptyExamCleaner
            courseData={courseData}
            setCourseData={handleCourseDataChange}
          />

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Button variant="outline" size="sm" onClick={() => navigate('/courses')} className="w-fit">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver a Cursos
              </Button>
              <div className="sm:border-l sm:border-gray-300 sm:pl-4">
                <h1 className="text-lg sm:text-xl font-semibold text-gray-900 break-words">{courseData.title}</h1>
                <p className="text-sm text-gray-500">Editando curso</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              {getStatusMessage() && !isManualSaving && (
                <span className={`text-xs sm:text-sm text-center sm:text-left ${getStatusColor()}`}>
                  {getStatusMessage()}
                </span>
              )}
              <Button
                onClick={handleManualSave}
                className="gap-2 w-full sm:w-auto"
                disabled={isManualSaving}
                variant={!isValid ? "destructive" : "default"}
              >
                <Save className="h-4 w-4" />
                {isManualSaving ? "Guardando..." : !isValid ? "Revisar Errores" : "Guardar Ahora"}
              </Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="info" className="flex-1 sm:flex-none">Información del Curso</TabsTrigger>
              <TabsTrigger value="content" className="flex-1 sm:flex-none">Contenido y Módulos</TabsTrigger>
              {profile?.role === 'admin' && (
                <TabsTrigger value="auto" className="flex-1 sm:flex-none">Estructura Automática</TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="info">
              <CourseInfoForm
                courseData={courseData}
                setCourseData={handleCourseDataChange}
                currentUser={profile}
                users={users}
                onSubmit={handleSubmit}
                onCancel={() => navigate('/courses')}
              />
            </TabsContent>

            <TabsContent value="content">
              <CourseContentTab
                courseData={courseData}
                setCourseData={(data) => handleCourseDataChange(data, true)}
                editingLesson={editingLesson}
                setEditingLesson={setEditingLesson}
                editingExam={editingExam}
                setEditingExam={setEditingExam}
                editingLiveClass={editingLiveClass}
                setEditingLiveClass={setEditingLiveClass}
              />
            </TabsContent>

            {profile?.role === 'admin' && (
              <TabsContent value="auto">
                <AutoStructureTab
                  courseData={courseData}
                  onStructureApplied={async () => {
                    // After applying, refetch courses to get fresh modules/lessons/etc
                    await refetchCourses();
                    // Switch to content tab so admin can see results
                    setActiveTab('content');
                  }}
                />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </LMSLayout>

      <CourseValidationDialog
        isOpen={showValidationDialog}
        onClose={() => setShowValidationDialog(false)}
        errors={validationErrors}
      />
    </>
  );
};

export default EditCourse;
