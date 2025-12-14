
import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Users, User } from "lucide-react";
import { User as UserType } from "@/contexts/LMSContext";

interface UserStatsCardsProps {
  users: UserType[];
}

export const UserStatsCards = ({ users }: UserStatsCardsProps) => {
  const statsCards = useMemo(() => {
    const totalUsers = users.length;
    const adminCount = users.filter(u => u.role === 'admin').length;
    const instructorCount = users.filter(u => u.role === 'instructor').length;
    const studentCount = users.filter(u => u.role === 'student').length;

    return [
      { title: "Total Usuarios", value: totalUsers, icon: Users, color: "text-blue-600", bgColor: "bg-blue-100" },
      { title: "Administradores", value: adminCount, icon: User, color: "text-red-600", bgColor: "bg-red-100" },
      { title: "Instructores", value: instructorCount, icon: User, color: "text-purple-600", bgColor: "bg-purple-100" },
      { title: "Estudiantes", value: studentCount, icon: User, color: "text-green-600", bgColor: "bg-green-100" },
    ];
  }, [users]);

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
