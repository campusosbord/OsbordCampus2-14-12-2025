import { Badge } from "@/components/ui/badge";
import { GraduationCap } from "lucide-react";

interface InstructorAccessBadgeProps {
  isInstructor: boolean;
  isAdmin: boolean;
  courseName?: string;
}

export const InstructorAccessBadge = ({ 
  isInstructor, 
  isAdmin, 
  courseName 
}: InstructorAccessBadgeProps) => {
  if (isAdmin) {
    return (
      <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-800">
        <GraduationCap className="w-3 h-3 mr-1" />
        Acceso Administrativo
      </Badge>
    );
  }

  if (isInstructor) {
    return (
      <Badge variant="outline" className="bg-emerald-50 border-emerald-200 text-emerald-800">
        <GraduationCap className="w-3 h-3 mr-1" />
        Instructor del Curso
      </Badge>
    );
  }

  return null;
};