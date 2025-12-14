
import { Card, CardContent } from "@/components/ui/card";
import { BookUser, Users, Book } from "lucide-react";
import { Assignment } from "@/contexts/types";

interface AssignmentStatsCardsProps {
  assignments: Assignment[];
}

export const AssignmentStatsCards = ({ assignments }: AssignmentStatsCardsProps) => {
  const totalAssignments = assignments.length;
  const activeAssignments = assignments.filter(a => a.status === 'active').length;
  const completedAssignments = assignments.filter(a => a.status === 'completed').length;
  const totalEnrolledStudents = new Set(assignments.map(a => a.studentId)).size;

  const statsCards = [
    { title: "Total Asignaciones", value: totalAssignments, icon: BookUser, color: "text-blue-600", bgColor: "bg-blue-100" },
    { title: "Asignaciones Activas", value: activeAssignments, icon: Book, color: "text-green-600", bgColor: "bg-green-100" },
    { title: "Completadas", value: completedAssignments, icon: BookUser, color: "text-purple-600", bgColor: "bg-purple-100" },
    { title: "Estudiantes Inscritos", value: totalEnrolledStudents, icon: Users, color: "text-orange-600", bgColor: "bg-orange-100" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statsCards.map((stat, index) => (
        <Card key={index} className="hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-full ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
