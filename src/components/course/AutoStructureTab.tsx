import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useSupabaseModules } from "@/hooks/supabase/useSupabaseModules";
import { useSupabaseLessons, type SupabaseLessonData } from "@/hooks/supabase/useSupabaseLessons";
import { useSupabaseExams } from "@/hooks/supabase/useSupabaseExams";
import { useSupabaseExamQuestions } from "@/hooks/supabase/useSupabaseExamQuestions";
import { useSupabaseLiveClasses } from "@/hooks/supabase/useSupabaseLiveClasses";
import type { Course } from "@/contexts/LMSContext";

interface AutoStructureTabProps {
  courseData: Course;
  onStructureApplied?: () => void;
}

// Example JSON schema shown to the admin
const exampleSchema = {
  modules: [
    {
      title: "Módulo 1",
      description: "Descripción opcional",
      lessons: [
        {
          title: "Lección 1",
          description: "Texto opcional",
          type: "text", // text | image | video
          content: "Contenido en HTML o texto",
          duration: "30 min",
          video_url: "",
          image_url: ""
        }
      ],
      liveClasses: [
        {
          title: "Clase en vivo 1",
          description: "Opcional",
          scheduled_date: "2025-09-10", // YYYY-MM-DD
          scheduled_time: "10:00", // HH:mm
          platform: "zoom", // zoom | meet | custom
          meeting_link: "https://...",
          notes: "",
          custom_platform_name: ""
        }
      ],
      exams: [
        {
          title: "Examen 1",
          description: "Opcional",
          duration: "30 min",
          max_attempts: 2,
          exam_questions: [
            {
              question: "¿El sol es una estrella?",
              type: "true_false", // true_false | multiple_choice
              options: ["verdadero", "falso"],
              correct_answer: "verdadero",
              points: 1
            },
            {
              question: "Selecciona el lenguaje tipado",
              type: "multiple_choice",
              options: ["JavaScript", "TypeScript", "HTML", "CSS"],
              correct_answer: "TypeScript",
              points: 2
            }
          ]
        }
      ]
    }
  ]
};

export const AutoStructureTab = ({ courseData, onStructureApplied }: AutoStructureTabProps) => {
  const [jsonText, setJsonText] = useState<string>(JSON.stringify(exampleSchema, null, 2));
  const [applying, setApplying] = useState(false);
  const { toast } = useToast();

  const { createModule } = useSupabaseModules();
  const { createLesson } = useSupabaseLessons();
  const { createExam } = useSupabaseExams();
  const { createQuestion } = useSupabaseExamQuestions();
  const { createLiveClass } = useSupabaseLiveClasses();

  const handleApply = async () => {
    if (applying) return;

    setApplying(true);
    try {
      let parsed: any;
      try {
        parsed = JSON.parse(jsonText);
      } catch (err) {
        toast({
          title: "JSON inválido",
          description: "Revisa la sintaxis del JSON.",
          variant: "destructive"
        });
        return;
      }

      if (!parsed || !Array.isArray(parsed.modules)) {
        toast({
          title: "Estructura inválida",
          description: "El JSON debe tener un arreglo 'modules'.",
          variant: "destructive"
        });
        return;
      }

      // Crear módulos secuencialmente para preservar el orden
      let moduleOrder = courseData.modules.length; // anexar si ya existen
      for (const mod of parsed.modules as any[]) {
        const modulePayload = {
          title: String(mod.title || "Nuevo Módulo"),
          description: String(mod.description || ""),
          course_id: courseData.id,
          order_index: moduleOrder,
        } as const;

        const moduleRes = await createModule(modulePayload);
        if (moduleRes.error || !moduleRes.data) {
          throw new Error("No se pudo crear el módulo: " + modulePayload.title);
        }
        const moduleId = moduleRes.data.id as string;

        // Crear lecciones
        let lessonOrder = 0;
        const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
        for (const les of lessons) {
          const lessonPayload: SupabaseLessonData = {
            title: String(les.title || "Nueva Lección"),
            description: String(les.description || ""),
            type: (les.type === "image" || les.type === "video") ? les.type : "text",
            content: String(les.content || ""),
            duration: String(les.duration || "30 min"),
            module_id: moduleId,
            order_index: lessonOrder,
            video_url: les.video_url || undefined,
            image_url: les.image_url || undefined,
          };
          const res = await createLesson(lessonPayload);
          if ((res as any).error) {
            throw new Error("No se pudo crear la lección: " + lessonPayload.title);
          }
          lessonOrder++;
        }

        // Crear clases en vivo
        let liveOrder = 0;
        const liveClasses = Array.isArray(mod.liveClasses) ? mod.liveClasses : [];
        for (const lc of liveClasses) {
          const livePayload = {
            title: String(lc.title || "Clase en vivo"),
            description: String(lc.description || ""),
            module_id: moduleId,
            course_id: courseData.id,
            scheduled_date: lc.scheduled_date || null,
            scheduled_time: String(lc.scheduled_time || "10:00"),
            platform: String(lc.platform || "zoom"),
            meeting_link: String(lc.meeting_link || ""),
            notes: String(lc.notes || ""),
            custom_platform_name: String(lc.custom_platform_name || ""),
            order_index: liveOrder,
          };
          const res = await createLiveClass(livePayload);
          if (res.error) {
            throw new Error("No se pudo crear la clase en vivo: " + livePayload.title);
          }
          liveOrder++;
        }

        // Crear exámenes
        let examOrder = 0;
        const exams = Array.isArray(mod.exams) ? mod.exams : [];
        for (const ex of exams) {
          const examPayload = {
            title: String(ex.title || "Examen"),
            description: String(ex.description || ""),
            module_id: moduleId,
            duration: String(ex.duration || "30 min"),
            order_index: examOrder,
            max_attempts: Number.isFinite(ex.max_attempts) ? Number(ex.max_attempts) : 2,
          };
          const res = await createExam(examPayload);
          if (res.error || !res.data) {
            throw new Error("No se pudo crear el examen: " + examPayload.title);
          }
          const examId = (res.data as any).id as string;

          // Crear preguntas del examen (si vienen en el JSON)
          const questions = Array.isArray(ex.exam_questions) ? ex.exam_questions : [];
          let qOrder = 0;
          for (const q of questions) {
            const type = (q.type === "true_false" || q.type === "multiple_choice") ? q.type : "multiple_choice";
            const options = Array.isArray(q.options) ? q.options : (type === "true_false" ? ["verdadero", "falso"] : []);
            const questionPayload = {
              exam_id: examId,
              question: String(q.question || "Pregunta"),
              type,
              options,
              correct_answer: String(q.correct_answer ?? (type === "true_false" ? "verdadero" : "")),
              points: Number.isFinite(q.points) ? Number(q.points) : 1,
              order_index: Number.isFinite(q.order_index) ? Number(q.order_index) : qOrder,
            };
            const qRes = await createQuestion(questionPayload);
            if (qRes.error) {
              throw new Error("No se pudo crear la pregunta: " + questionPayload.question);
            }
            qOrder++;
          }
          examOrder++;
        }

        moduleOrder++;
      }

      toast({
        title: "Estructura creada",
        description: "Se han creado módulos, lecciones, clases en vivo y exámenes.",
      });
      onStructureApplied?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "No se pudo crear la estructura",
        variant: "destructive",
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Estructura Automática</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Solo visible para administradores. Pega un JSON con la estructura del curso. Se crearán
            módulos, lecciones, clases en vivo y exámenes automáticamente.
          </p>

          <div className="space-y-2">
            <Label>JSON de estructura</Label>
            <Textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={20}
              className="font-mono text-xs"
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={handleApply} disabled={applying}>
              {applying ? "Aplicando..." : "Aplicar estructura"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
