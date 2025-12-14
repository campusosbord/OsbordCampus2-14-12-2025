
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, User, Clock, AlertTriangle, CheckCircle, XCircle, RotateCcw } from "lucide-react";
import { Assignment } from "@/contexts/types";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { AssignmentStatusDropdown } from "./AssignmentStatusDropdown";

interface AssignmentItemCompactProps {
  assignment: Assignment;
  isSelected: boolean;
  onSelect: (assignmentId: string, checked: boolean) => void;
  onRemove: (courseId: string, studentId: string) => void;
  onStatusChange?: (assignmentId: string, action: 'complete' | 'cancel' | 'reactivate') => void;
}

export const AssignmentItemCompact = ({ 
  assignment, 
  isSelected, 
  onSelect, 
  onRemove,
  onStatusChange 
}: AssignmentItemCompactProps) => {
  const statusConfig = {
    active: {
      color: 'bg-green-100 text-green-800 border-green-300',
      bgColor: 'bg-green-50/50',
      text: 'Activa',
      icon: null
    },
    completed: {
      color: 'bg-blue-100 text-blue-800 border-blue-300',
      bgColor: 'bg-blue-50/50',
      text: 'Completada',
      icon: CheckCircle
    },
    expired: {
      color: 'bg-red-100 text-red-800 border-red-300',
      bgColor: 'bg-red-50/50',
      text: 'Expirada',
      icon: AlertTriangle
    },
    cancelled: {
      color: 'bg-gray-100 text-gray-800 border-gray-300',
      bgColor: 'bg-gray-50/50',
      text: 'Cancelada',
      icon: XCircle
    }
  };

  const config = statusConfig[assignment.status];
  const StatusIcon = config.icon;
  
  // Check if assignment is expired but was completed before expiration
  const isExpired = assignment.status === 'expired';
  const wasCompletedBeforeExpiration = assignment.status === 'completed' && assignment.expiresAt && new Date(assignment.expiresAt) < new Date();
  const hasExpiration = assignment.expiresAt;

  const handleStatusChange = (assignmentId: string, action: 'complete' | 'cancel' | 'reactivate') => {
    if (onStatusChange) {
      onStatusChange(assignmentId, action);
    }
  };

  return (
    <div className={`p-3 border rounded-md ${config.bgColor} transition-all hover:shadow-sm`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => onSelect(assignment.id, checked as boolean)}
          />
          
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {StatusIcon && (
              <StatusIcon className={`h-4 w-4 flex-shrink-0 ${
                assignment.status === 'expired' ? 'text-red-600' : 
                assignment.status === 'completed' ? 'text-blue-600' :
                assignment.status === 'cancelled' ? 'text-gray-600' : 'text-gray-600'
              }`} />
            )}
            {isExpired && !StatusIcon && (
              <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-medium text-sm truncate">{assignment.courseName}</h4>
              </div>
              <div className="text-xs text-gray-600 space-y-1">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {assignment.studentName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDistanceToNow(assignment.assignedAt, { 
                      addSuffix: true,
                      locale: es 
                    })}
                  </span>
                  {hasExpiration && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {isExpired ? 'Expirada' : `Expira ${formatDistanceToNow(assignment.expiresAt!, { 
                        addSuffix: true,
                        locale: es 
                      })}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge className={`${config.color} text-xs`}>
            {config.text}
          </Badge>
          {/* Show additional indicator if completed but time has expired */}
          {wasCompletedBeforeExpiration && (
            <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300 text-xs">
              Tiempo expirado
            </Badge>
          )}
          <AssignmentStatusDropdown
            assignment={assignment}
            onStatusChange={handleStatusChange}
            onRemove={onRemove}
          />
        </div>
      </div>
    </div>
  );
};
