
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Course } from "@/contexts/LMSContext";

interface CourseCompletionModuleSummaryProps {
  course: Course;
  completedLessons: string[];
  examResults: any[];
  userId: string;
}

export const CourseCompletionModuleSummary = ({
  course,
  completedLessons,
  examResults,
  userId
}: CourseCompletionModuleSummaryProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen por Módulos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {course.modules.map((module, index) => {
            const moduleLessonsCompleted = module.lessons.filter(lesson => 
              completedLessons.includes(lesson.id)
            ).length;
            const moduleExamsCompleted = module.exams.filter(exam => 
              examResults.some(result => result.examId === exam.id && result.studentId === userId)
            ).length;
            
            const moduleCompleted = (moduleLessonsCompleted === module.lessons.length && 
                                   moduleExamsCompleted === module.exams.length);
            
            return (
              <div key={module.id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                <div>
                  <h4 className="font-medium">{module.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    {moduleLessonsCompleted}/{module.lessons.length} lecciones
                    {module.exams.length > 0 && `, ${moduleExamsCompleted}/${module.exams.length} exámenes`}
                  </p>
                </div>
                <Badge variant={moduleCompleted ? "default" : "secondary"}>
                  {moduleCompleted ? "Completado" : "En progreso"}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
