
import { Badge } from "@/components/ui/badge";
import type { Course } from "@/contexts/LMSContext";

interface CourseCardBadgesProps {
  course: Course;
  isExpired: boolean;
  isCompleted: boolean;
  isApproved: boolean | null;
}

export const CourseCardBadges = ({
  course,
  isExpired,
  isCompleted,
  isApproved
}: CourseCardBadgesProps) => {
  return (
    <div className="flex flex-wrap gap-1">
      <Badge variant="secondary" className="text-[10px] px-1 py-0">
        {course.category}
      </Badge>
      {course.published && (
        <Badge variant="default" className="text-[10px] px-1 py-0">
          Publicado
        </Badge>
      )}
      {isExpired && (
        <Badge className="text-[10px] px-1 py-0 bg-red-600 hover:bg-red-700">
          Expirado
        </Badge>
      )}
      {isCompleted && !isExpired && (
        <Badge className={`text-[10px] px-1 py-0 ${
          isApproved 
            ? 'bg-green-600 hover:bg-green-700' 
            : 'bg-red-600 hover:bg-red-700'
        }`}>
          {isApproved ? 'Aprobado' : 'Reprobado'}
        </Badge>
      )}
    </div>
  );
};
