import { useParams, useNavigate } from "react-router-dom";
import { LMSLayout } from "@/components/LMSLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLMS } from "@/contexts/LMSContext";
import { Book, User, Users, ArrowLeft, Play, FileText, Award } from "lucide-react";

const CourseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, courses, users } = useLMS();

  const course = courses.find(c => c.id === id);

  if (!course) {
    return (
      <LMSLayout title="Curso no encontrado">
        <div className="text-center py-12">
          <Book className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Curso no encontrado</h3>
          <p className="text-gray-600 mb-6">El curso que buscas no existe o fue eliminado.</p>
          <Button onClick={() => navigate('/courses')}>
            Volver a Cursos
          </Button>
        </div>
      </LMSLayout>
    );
  }

  const enrolledStudents = users.filter(user => course.students.includes(user.id));
  const isEnrolled = currentUser?.role === 'student' && course.students.includes(currentUser.id);
  const canEdit = currentUser?.role === 'admin' || 
    (currentUser?.role === 'instructor' && course.instructor === currentUser.id);

  const totalLessons = course.modules.reduce((total, module) => total + module.lessons.length, 0);
  const totalExams = course.modules.reduce((total, module) => total + module.exams.length, 0);

  return (
    <LMSLayout title="Detalles del Curso">
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" size="sm" onClick={() => navigate('/courses')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver a Cursos
          </Button>
        </div>

        {/* Course Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {course.coverImage && (
                      <img 
                        src={course.coverImage} 
                        alt={course.title}
                        className="w-full h-48 object-cover rounded-lg mb-4"
                      />
                    )}
                    <CardTitle className="text-2xl mb-2">{course.title}</CardTitle>
                    <p className="text-gray-600 mb-4">{course.description}</p>
                    
                    <div className="flex flex-wrap gap-2 mb-4">
                      <Badge variant="secondary">
                        {course.category}
                      </Badge>
                      {course.published && (
                        <Badge variant="default">
                          Publicado
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Instructor</p>
                        <p className="font-medium">{course.instructorName}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Estudiantes</p>
                        <p className="font-medium">{course.students.length}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-primary">{course.modules.length}</p>
                      <p className="text-xs text-gray-600">Módulos</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-600">{totalLessons}</p>
                      <p className="text-xs text-gray-600">Lecciones</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-purple-600">{totalExams}</p>
                      <p className="text-xs text-gray-600">Exámenes</p>
                    </div>
                  </div>
                  
                  {course.duration && (
                    <div>
                      <p className="text-sm text-gray-600">Duración</p>
                      <p className="font-medium">{course.duration}</p>
                    </div>
                  )}

                  {canEdit && (
                    <div className="flex gap-2 pt-4">
                      <Button onClick={() => navigate(`/courses/${course.id}/edit`)}>
                        Editar Curso
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Modules */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Contenido del Curso</CardTitle>
              </CardHeader>
              <CardContent>
                {course.modules.length > 0 ? (
                  <div className="space-y-6">
                    {course.modules
                      .sort((a, b) => a.order - b.order)
                      .map((module, moduleIndex) => (
                      <div key={module.id} className="border rounded-lg p-4">
                        <div className="mb-4">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">
                            Módulo {moduleIndex + 1}: {module.title}
                          </h3>
                          {module.description && (
                            <p className="text-sm text-gray-600">{module.description}</p>
                          )}
                        </div>

                        {/* Lessons */}
                        {module.lessons.length > 0 && (
                          <div className="mb-4">
                            <h4 className="font-medium text-gray-800 mb-2">Lecciones</h4>
                            <div className="space-y-2">
                              {module.lessons
                                .sort((a, b) => a.order - b.order)
                                .map((lesson, lessonIndex) => (
                                <div key={lesson.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                    {lesson.type === 'video' ? (
                                      <Play className="h-3 w-3 text-blue-600" />
                                    ) : (
                                      <FileText className="h-3 w-3 text-blue-600" />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <h5 className="font-medium text-gray-900 text-sm">
                                      {lessonIndex + 1}. {lesson.title}
                                    </h5>
                                    <p className="text-xs text-gray-600">{lesson.description}</p>
                                  </div>
                                  <Badge variant="outline" className="text-xs">
                                    {lesson.type}
                                  </Badge>
                                  <span className="text-xs text-gray-500">{lesson.duration}</span>
                                  {currentUser?.role === 'student' && isEnrolled && (
                                    <Progress value={Math.random() * 100} className="w-16" />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Exams */}
                        {module.exams.length > 0 && (
                          <div>
                            <h4 className="font-medium text-gray-800 mb-2">Exámenes</h4>
                            <div className="space-y-2">
                              {module.exams
                                .sort((a, b) => a.order - b.order)
                                .map((exam, examIndex) => (
                                <div key={exam.id} className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                                  <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                                    <Award className="h-3 w-3 text-purple-600" />
                                  </div>
                                  <div className="flex-1">
                                    <h5 className="font-medium text-gray-900 text-sm">
                                      {examIndex + 1}. {exam.title}
                                    </h5>
                                    <p className="text-xs text-gray-600">{exam.description}</p>
                                  </div>
                                  <Badge variant="secondary" className="text-xs">
                                    {exam.questions.length} pregunta{exam.questions.length !== 1 ? 's' : ''}
                                  </Badge>
                                  <span className="text-xs text-gray-500">{exam.duration}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Book className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">No hay módulos disponibles aún</p>
                    {canEdit && (
                      <Button variant="outline" className="mt-4" onClick={() => navigate(`/courses/${course.id}/edit`)}>
                        Agregar Primer Módulo
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - keep existing code for student progress and enrolled students */}
          <div className="space-y-6">
            {currentUser?.role === 'student' && isEnrolled && (
              <Card>
                <CardHeader>
                  <CardTitle>Tu Progreso</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-gray-600">Progreso General</span>
                        <span className="text-sm font-medium">65%</span>
                      </div>
                      <Progress value={65} />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-primary">
                          {Math.floor(totalLessons * 0.65)}
                        </p>
                        <p className="text-xs text-gray-600">Lecciones Completadas</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-green-600">
                          {totalLessons - Math.floor(totalLessons * 0.65)}
                        </p>
                        <p className="text-xs text-gray-600">Lecciones Restantes</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Estudiantes Inscritos ({enrolledStudents.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {enrolledStudents.length > 0 ? (
                  <div className="space-y-3">
                    {enrolledStudents.slice(0, 5).map((student) => (
                      <div key={student.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-sm font-medium">
                          {student.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {student.name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    ))}
                    
                    {enrolledStudents.length > 5 && (
                      <p className="text-xs text-gray-500 text-center pt-2">
                        +{enrolledStudents.length - 5} estudiantes más
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-4">
                    No hay estudiantes inscritos
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Estadísticas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Fecha de creación:</span>
                    <span className="text-sm font-medium">
                      {course.createdAt.toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total módulos:</span>
                    <span className="text-sm font-medium">{course.modules.length}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total lecciones:</span>
                    <span className="text-sm font-medium">{totalLessons}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total exámenes:</span>
                    <span className="text-sm font-medium">{totalExams}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Estado:</span>
                    <Badge 
                      variant={course.published ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {course.published ? "Publicado" : "Borrador"}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </LMSLayout>
  );
};

export default CourseDetails;
