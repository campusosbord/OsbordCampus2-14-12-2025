
import React from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Book, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { UserActionButtons } from "./UserActionButtons";
import { formatDate, getUserExpiredAssignments, getUserExpiringSoonAssignments } from "@/lib/utils";
import type { User } from "@/contexts/types";

interface UserTableRowProps {
  user: User;
  currentUser: any;
  assignments: any[];
  updating?: Set<string>;
  onEdit: (user: User) => void;
  onAssignCourse: (user: User) => void;
  onUnassignCourse: (user: User) => void;
  onDelete: (userId: string) => void;
}

const UserTableRow = React.memo(({
  user,
  currentUser,
  assignments = [],
  updating = new Set(),
  onEdit,
  onAssignCourse,
  onUnassignCourse,
  onDelete
}: UserTableRowProps) => {
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'instructor': return 'bg-blue-100 text-blue-800';
      case 'student': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleText = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'instructor': return 'Instructor';
      case 'student': return 'Estudiante';
      default: return role;
    }
  };

  // Ensure assignments is an array before using it
  const safeAssignments = Array.isArray(assignments) ? assignments : [];

  // Get assignment status for students - optimized
  const userAssignments = React.useMemo(() => {
    return safeAssignments.filter(assignment => 
      assignment.student_id === user.id || assignment.studentId === user.id
    );
  }, [safeAssignments, user.id]);

  const expiredAssignments = React.useMemo(() => {
    return getUserExpiredAssignments(user.id, safeAssignments);
  }, [user.id, safeAssignments]);

  const expiringSoonAssignments = React.useMemo(() => {
    return getUserExpiringSoonAssignments(user.id, safeAssignments);
  }, [user.id, safeAssignments]);

  const hasExpiredAssignments = Array.isArray(expiredAssignments) && expiredAssignments.length > 0;
  const hasExpiringSoon = Array.isArray(expiringSoonAssignments) && expiringSoonAssignments.length > 0;

  // Calculate enrolled courses count - optimized
  const enrolledCoursesCount = React.useMemo(() => {
    if (user.enrolledCourses && Array.isArray(user.enrolledCourses) && user.enrolledCourses.length > 0) {
      return user.enrolledCourses.length;
    }
    
    // Count active and completed assignments (exclude cancelled and expired)
    const activeAssignments = userAssignments.filter(assignment => 
      assignment.status === 'active' || assignment.status === 'completed'
    );
    
    return activeAssignments.length;
  }, [user.enrolledCourses, userAssignments]);

  const isUpdating = updating.has(user.id);

  return (
    <TableRow className={isUpdating ? 'opacity-75' : ''}>
      <TableCell className="min-w-0">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <div className="w-6 h-6 md:w-8 md:h-8 bg-primary rounded-full flex items-center justify-center text-white font-medium text-xs md:text-sm flex-shrink-0">
            {isUpdating ? (
              <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin" />
            ) : (
              user.name?.charAt(0) || '?'
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-medium text-xs md:text-sm break-anywhere">{user.name || 'Sin nombre'}</span>
            {user.role === 'student' && (hasExpiredAssignments || hasExpiringSoon) && (
              <div className="flex gap-1 mt-1 flex-wrap">
                {hasExpiredAssignments && (
                  <Badge variant="destructive" className="text-xs gap-1 px-1 py-0">
                    <AlertTriangle className="h-2 w-2 md:h-3 md:w-3" />
                    <span className="hidden sm:inline">{expiredAssignments.length} vencida{expiredAssignments.length !== 1 ? 's' : ''}</span>
                    <span className="sm:hidden">{expiredAssignments.length}</span>
                  </Badge>
                )}
                {hasExpiringSoon && (
                  <Badge variant="secondary" className="text-xs gap-1 px-1 py-0">
                    <Clock className="h-2 w-2 md:h-3 md:w-3" />
                    <span className="hidden sm:inline">{expiringSoonAssignments.length} por vencer</span>
                    <span className="sm:hidden">{expiringSoonAssignments.length}</span>
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell className="text-gray-600 min-w-0">
        <span className="break-anywhere text-xs md:text-sm">{user.email || 'Sin email'}</span>
      </TableCell>
      <TableCell className="min-w-0">
        <Badge className={`${getRoleColor(user.role)} text-xs px-1 md:px-2 py-0 md:py-1`}>
          <span className="hidden sm:inline">{getRoleText(user.role)}</span>
          <span className="sm:hidden">
            {user.role === 'admin' ? 'Adm' : user.role === 'instructor' ? 'Inst' : 'Est'}
          </span>
        </Badge>
      </TableCell>
      <TableCell className="min-w-0">
        <div className="flex items-center gap-1">
          <Book className="h-3 w-3 md:h-4 md:w-4 text-gray-400 flex-shrink-0" />
          <span className="text-xs md:text-sm">{enrolledCoursesCount}</span>
        </div>
      </TableCell>
      <TableCell className="text-gray-600 hidden md:table-cell">
        <span className="text-xs md:text-sm">{formatDate(user.createdAt)}</span>
      </TableCell>
      <TableCell className="text-right min-w-0">
        <UserActionButtons
          user={user}
          currentUser={currentUser}
          assignments={assignments}
          isUpdating={isUpdating}
          onEdit={onEdit}
          onAssignCourse={onAssignCourse}
          onUnassignCourse={onUnassignCourse}
          onDelete={onDelete}
        />
      </TableCell>
    </TableRow>
  );
});

UserTableRow.displayName = 'UserTableRow';

export { UserTableRow };
