import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Play, CheckCircle, Trophy, AlertTriangle, Award, Video, Calendar, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useState } from "react";
import { shouldAllowExamAccess } from "@/utils/courseInteractionUtils";
import type { Module } from "@/contexts/LMSContext";

interface CourseModuleListProps {
  modules: Module[];
  currentModuleIndex: number;
  currentLessonIndex: number;
  currentLiveClassId: string | null;
  completedLessons: string[];
  currentUserId: string;
  onLessonSelect: (moduleIndex: number, lessonIndex: number) => void;
  onLiveClassSelect: (liveClassId: string) => void;
  onExamStart: (examId: string) => void;
  onExamResultsView: (examId: string) => void;
  getExamResults: (studentId: string, examId: string) => any[];
  maxExamAttempts?: number;
  isCourseCompleted?: boolean;
}

export const CourseModuleList = ({
  modules,
  currentModuleIndex,
  currentLessonIndex,
  currentLiveClassId,
  completedLessons,
  currentUserId,
  onLessonSelect,
  onLiveClassSelect,
  onExamStart,
  onExamResultsView,
  getExamResults,
  maxExamAttempts = 2,
  isCourseCompleted = false
}: CourseModuleListProps) => {
  // State to track which modules are collapsed (default: all expanded)
  const [collapsedModules, setCollapsedModules] = useState<Set<string>>(new Set());

  const toggleModuleCollapse = (moduleId: string) => {
    setCollapsedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const getLiveClassStatus = (liveClass: any) => {
    const now = new Date();
    const classDate = new Date(liveClass.scheduledDate);
    const [hours, minutes] = liveClass.scheduledTime.split(':').map(Number);
    classDate.setHours(hours, minutes, 0, 0);
    
    const diffMs = classDate.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < -2) {
      return { status: 'Finalizada', variant: 'secondary' as const, color: 'text-gray-500' };
    } else if (diffHours < 0) {
      return { status: 'En vivo', variant: 'destructive' as const, color: 'text-red-500' };
    } else if (diffHours < 24) {
      return { status: 'Próxima', variant: 'default' as const, color: 'text-blue-500' };
    } else {
      return { status: 'Programada', variant: 'outline' as const, color: 'text-purple-500' };
    }
  };

  return (
    <CardContent>
      <div className="space-y-4">
        {modules?.map((module, moduleIndex) => (
          <Collapsible 
            key={module.id} 
            open={!collapsedModules.has(module.id)}
            onOpenChange={() => toggleModuleCollapse(module.id)}
          >
            <div className="space-y-2">
              <CollapsibleTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="w-full justify-between p-2 h-auto font-medium text-sm group"
                >
                  <div className="text-left min-w-0">
                    <h4 className="font-medium text-sm group-hover:text-black break-words whitespace-normal">
                      {module.title}
                    </h4>
                    {module.description && (
                      <p className="text-xs text-muted-foreground group-hover:text-gray-300 mt-1 leading-relaxed break-words whitespace-normal overflow-hidden max-h-16">
                        {module.description}
                      </p>
                    )}
                  </div>
                  {collapsedModules.has(module.id) ? (
                    <ChevronDown className="h-4 w-4 flex-shrink-0" />
                  ) : (
                    <ChevronUp className="h-4 w-4 flex-shrink-0" />
                  )}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="space-y-1 ml-2">
                  {/* Lessons */}
                  {(module.lessons || []).map((lesson, lessonIndex) => {
                    const isSelected = moduleIndex === currentModuleIndex && lessonIndex === currentLessonIndex && !currentLiveClassId;
                    return (
                      <Button
                        key={lesson.id}
                        variant={isSelected ? "default" : "ghost"}
                        size="sm"
                        className="w-full justify-start h-auto p-2 group"
                        onClick={() => onLessonSelect(moduleIndex, lessonIndex)}
                      >
                        <div className="flex items-center gap-2 w-full">
                          {completedLessons.includes(lesson.id) ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          <div className="flex-1 text-left">
                            <div className="text-xs font-medium">{lesson.title}</div>
                            <div className={`text-xs ${isSelected ? 'text-white' : 'text-muted-foreground group-hover:text-gray-600'}`}>
                              {lesson.duration}
                            </div>
                          </div>
                        </div>
                      </Button>
                    );
                  })}

                  {/* Live Classes - FIXED: Proper handling of liveClasses array */}
                  {(module.liveClasses || []).map((liveClass) => {
                    if (!liveClass || !liveClass.id) {
                      return null; // Skip invalid live class objects
                    }
                    
                    const classStatus = getLiveClassStatus(liveClass);
                    const isSelected = currentLiveClassId === liveClass.id;
                    
                    return (
                      <Button
                        key={liveClass.id}
                        variant={isSelected ? "default" : "ghost"}
                        size="sm"
                        className="w-full justify-start h-auto p-3 min-h-[70px] border-l-2 border-l-purple-300 group"
                        onClick={() => onLiveClassSelect(liveClass.id)}
                      >
                        <div className="flex items-start gap-3 w-full">
                          <Video className={`h-4 w-4 flex-shrink-0 mt-0.5 ${classStatus.color} group-hover:text-white`} />
                          <div className="flex-1 text-left min-w-0">
                            <div className="text-xs font-medium break-words leading-tight">
                              {liveClass.title}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 group-hover:text-gray-600" />
                                <span className="text-xs text-muted-foreground group-hover:text-gray-600">
                                  {format(liveClass.scheduledDate, "dd/MM", { locale: es })}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3 group-hover:text-gray-600" />
                                <span className="text-xs text-muted-foreground group-hover:text-gray-600">
                                  {liveClass.scheduledTime}
                                </span>
                              </div>
                            </div>
                            <div className="mt-1">
                              <Badge variant={classStatus.variant} className="text-xs">
                                {classStatus.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Button>
                    );
                  })}
                  
                  {/* Exams */}
                  {(module.exams || [])
                    .filter(exam => exam.questions && exam.questions.length > 0)
                    .map((exam, examIndex) => {
                    const existingResults = getExamResults(currentUserId, exam.id);
                    const hasResults = existingResults.length > 0;
                    const examMaxAttempts = exam.maxAttempts || maxExamAttempts;
                    const attemptsLeft = examMaxAttempts - existingResults.length;
                    
                    const hasPerfectScore = existingResults.some(result => result.percentage === 100);
                    const canRetake = attemptsLeft > 0 && !hasPerfectScore;
                    const canAccessExam = shouldAllowExamAccess(isCourseCompleted);
                    
                    return (
                      <Button
                        key={exam.id}
                        variant="outline"
                        size="sm"
                        className="w-full justify-start h-auto p-3 min-h-[70px] group"
                        onClick={() => {
                          if (!canAccessExam) {
                            // Course completed - only allow viewing results
                            if (hasResults) {
                              onExamResultsView(exam.id);
                            }
                            return;
                          }
                          
                          if (hasResults && canRetake) {
                            onExamStart(exam.id);
                          } else if (hasResults) {
                            onExamResultsView(exam.id);
                          } else {
                            onExamStart(exam.id);
                          }
                        }}
                        disabled={!canAccessExam ? !hasResults : (hasResults && !canRetake)}
                      >
                        <div className="flex items-start gap-3 w-full">
                          <Trophy className="h-4 w-4 flex-shrink-0 mt-0.5" />
                          <div className="flex-1 text-left min-w-0">
                            <div className="text-xs font-medium break-words leading-tight">
                              {!canAccessExam ? (hasResults ? 'Ver Resultados' : 'Examen No Disponible') : 
                               hasResults ? (canRetake ? 'Reintentar Examen' : 'Ver Resultados') : `Examen ${examIndex + 1}`}
                            </div>
                            <div className="text-xs text-muted-foreground group-hover:text-gray-600 mt-1 break-words">
                              {exam.title}
                            </div>
                            <div className="text-xs text-muted-foreground group-hover:text-gray-600">{exam.duration}</div>
                            
                            {!canAccessExam && (
                              <div className="flex items-center gap-1 mt-1">
                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                                  Curso completado
                                </Badge>
                              </div>
                            )}
                            
                            {canAccessExam && hasResults && (
                              <div className="flex items-center gap-1 mt-1">
                                {hasPerfectScore ? (
                                  <Badge variant="default" className="text-xs bg-green-600">
                                    Perfecto 100%
                                  </Badge>
                                ) : canRetake ? (
                                  <Badge variant="outline" className="text-xs">
                                    {attemptsLeft} intento{attemptsLeft !== 1 ? 's' : ''} restante{attemptsLeft !== 1 ? 's' : ''}
                                  </Badge>
                                ) : (
                                  <Badge variant="destructive" className="text-xs">
                                    Sin intentos
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                          {hasResults && (
                            <div className="flex flex-col items-center gap-1">
                              {hasPerfectScore ? (
                                <Award className="h-4 w-4 text-yellow-500 flex-shrink-0" />
                              ) : (
                                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                              )}
                              {!hasPerfectScore && attemptsLeft === 0 && (
                                <AlertTriangle className="h-3 w-3 text-red-500 flex-shrink-0" />
                              )}
                            </div>
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>
        )) || []}
      </div>
    </CardContent>
  );
};
