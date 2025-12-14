
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { useUnifiedAssignments } from "@/hooks/useUnifiedAssignments";
import { User, BookOpen, Users } from "lucide-react";
import { CourseStatusBadge } from "./CourseStatusBadge";

export const InstructorStudentsSection = () => {
  const { profile, users, courses, assignments, usersLoading } = useSupabaseLMS();
  const { getAssignmentStatus, getDaysRemaining } = useUnifiedAssignments();

  if (!profile || profile.role !== 'instructor') {
    return null;
  }

  // Debug logs removed to prevent console spam on re-renders

  // Get instructor's courses (from Supabase data)
  const instructorCourses = courses.filter(course => {
    return course.instructor_id === profile.id;
  });



  if (instructorCourses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Mis Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-yellow-600">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No tienes cursos asignados como instructor.</p>
            <p className="text-sm mt-2">Contacta al administrador si esto es un error.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Get ALL assignments for instructor's courses
  const instructorAssignments = assignments.filter(a => {
    return instructorCourses.some(course => course.id === a.course_id);
  });



  if (instructorAssignments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Mis Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No tienes estudiantes asignados a tus cursos aún.</p>
            <p className="text-sm mt-2">Los estudiantes aparecerán aquí cuando se les asigne alguno de tus cursos.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // CRITICAL: Show users loading state
  if (usersLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Mis Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50 animate-pulse" />
            <p>Cargando estudiantes...</p>
            <p className="text-sm text-gray-500 mt-2">
              Encontrados {instructorAssignments.length} asignaciones, cargando datos de usuarios...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // CRITICAL: If no users are loaded, show specific message
  if (users.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Mis Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-red-600">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-semibold">Error: No se pudieron cargar los usuarios</p>
            <p className="text-sm mt-2">Hay {instructorAssignments.length} asignaciones encontradas, pero no se pueden cargar los datos de los estudiantes.</p>
            <p className="text-xs mt-2 text-gray-500">
              Este error indica un problema con los permisos de base de datos (RLS) o la carga de usuarios.
            </p>
            <p className="text-xs mt-1 text-gray-500">
              Verifica que el hook useSupabaseUsers esté funcionando correctamente.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Create student-course data from assignments
  const studentsData = instructorAssignments.map(assignment => {
    const student = users.find(user => user.id === assignment.student_id);
    const course = courses.find(course => course.id === assignment.course_id);

    if (!student || !course) {
      return null;
    }

    const status = getAssignmentStatus(course.id, student.id);
    const daysRemaining = getDaysRemaining(course.id, student.id);



    return {
      student,
      course,
      status,
      daysRemaining,
      assignmentId: assignment.id,
      assignmentStatus: assignment.status,
      assignedAt: assignment.assigned_at
    };
  }).filter(Boolean);

  // Group by student and handle multiple assignments per student
  const uniqueStudents = studentsData.reduce((acc, current) => {
    if (!current) return acc;

    const existingStudent = acc.find(item => item.student.id === current.student.id);
    if (existingStudent) {
      const existingCourse = existingStudent.courses.find(c => c.course.id === current.course.id);
      if (existingCourse) {
        const currentDate = new Date(current.assignedAt);
        const existingDate = new Date(existingCourse.assignedAt || '1970-01-01');
        if (currentDate > existingDate) {
          existingCourse.status = current.status;
          existingCourse.daysRemaining = current.daysRemaining;
          existingCourse.assignedAt = current.assignedAt;
        }
      } else {
        existingStudent.courses.push({
          course: current.course,
          status: current.status,
          daysRemaining: current.daysRemaining,
          assignedAt: current.assignedAt
        });
      }
    } else {
      acc.push({
        student: current.student,
        courses: [{
          course: current.course,
          status: current.status,
          daysRemaining: current.daysRemaining,
          assignedAt: current.assignedAt
        }]
      });
    }
    return acc;
  }, [] as any[]);

  if (uniqueStudents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Mis Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No se pudieron procesar los datos de estudiantes.</p>
            <p className="text-sm mt-2">Verifica los logs de la consola para más información.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Mis Estudiantes ({uniqueStudents.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Estudiante</TableHead>
              <TableHead>Cursos Asignados</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {uniqueStudents.map((studentData) => (
              <TableRow key={studentData.student.id} className="hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 group-hover:text-foreground">{studentData.student.name}</p>
                      <p className="text-sm text-gray-500 group-hover:text-foreground">{studentData.student.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    {studentData.courses.map((courseData: any, index: number) => (
                      <div key={index} className="flex items-center gap-2">
                        <BookOpen className="h-3 w-3 text-gray-400" />
                        <span className="text-sm text-gray-700 group-hover:text-foreground">{courseData.course.title}</span>
                      </div>
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    {studentData.courses.map((courseData: any, index: number) => (
                      <CourseStatusBadge
                        key={index}
                        status={courseData.status}
                        daysRemaining={courseData.daysRemaining}
                      />
                    ))}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
