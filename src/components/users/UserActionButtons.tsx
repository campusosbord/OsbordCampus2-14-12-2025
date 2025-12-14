
import React from "react";
import { Button } from "@/components/ui/button";
import { Edit, Book, UserMinus, Trash, Loader2 } from "lucide-react";
import type { User } from "@/contexts/types";

interface UserActionButtonsProps {
  user: User;
  currentUser: any;
  assignments: any[];
  isUpdating?: boolean;
  onEdit: (user: User) => void;
  onAssignCourse: (user: User) => void;
  onUnassignCourse: (user: User) => void;
  onDelete: (userId: string) => void;
}

const UserActionButtons = React.memo(({
  user,
  currentUser,
  assignments = [],
  isUpdating = false,
  onEdit,
  onAssignCourse,
  onUnassignCourse,
  onDelete
}: UserActionButtonsProps) => {
  // Calculate enrolled courses count from assignments - memoized
  const enrolledCoursesCount = React.useMemo(() => {
    if (user.enrolledCourses && Array.isArray(user.enrolledCourses)) {
      return user.enrolledCourses.length;
    }
    // Fallback: count from assignments
    if (Array.isArray(assignments)) {
      return assignments.filter(assignment => assignment.student_id === user.id).length;
    }
    return 0;
  }, [user.enrolledCourses, assignments, user.id]);

  return (
    <div className="flex items-center justify-end gap-2">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => onEdit(user)}
        disabled={isUpdating}
      >
        {isUpdating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Edit className="h-4 w-4" />
        )}
      </Button>
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => onAssignCourse(user)}
        disabled={isUpdating}
      >
        <Book className="h-4 w-4" />
      </Button>
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => onUnassignCourse(user)}
        disabled={enrolledCoursesCount === 0 || isUpdating}
      >
        <UserMinus className="h-4 w-4" />
      </Button>
      <Button 
        variant="destructive" 
        size="sm" 
        onClick={() => onDelete(user.id)}
        disabled={user.id === currentUser?.id || isUpdating}
      >
        <Trash className="h-4 w-4" />
      </Button>
    </div>
  );
});

UserActionButtons.displayName = 'UserActionButtons';

export { UserActionButtons };
