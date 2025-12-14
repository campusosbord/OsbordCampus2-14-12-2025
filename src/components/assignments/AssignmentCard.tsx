
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Clock, AlertTriangle } from "lucide-react";
import { Assignment } from "@/contexts/types";
import { formatTimeRemaining } from "@/lib/utils";

interface AssignmentCardProps {
  assignment: Assignment;
  onRemove: (courseId: string, studentId: string) => void;
}

export const AssignmentCard = ({ assignment, onRemove }: AssignmentCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'cancelled': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCardBorderColor = (status: string) => {
    switch (status) {
      case 'active': return 'border-l-4 border-l-green-500';
      case 'completed': return 'border-l-4 border-l-blue-500';
      case 'cancelled': return 'border-l-4 border-l-gray-500';
      case 'expired': return 'border-l-4 border-l-red-500';
      default: return 'border-l-4 border-l-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Activo';
      case 'completed': return 'Completado';
      case 'cancelled': return 'Cancelado';
      case 'expired': return 'Expirado';
      default: return status;
    }
  };

  const timeRemaining = assignment.expiresAt ? formatTimeRemaining(assignment.expiresAt) : null;
  const isExpired = assignment.status === 'expired';

  return (
    <Card className={`hover:shadow-lg transition-shadow ${getCardBorderColor(assignment.status)}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg mb-2">{assignment.courseName}</CardTitle>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <User className="h-4 w-4" />
              <span>{assignment.studentName}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className={getStatusColor(assignment.status)}>
              {getStatusText(assignment.status)}
            </Badge>
            {isExpired && (
              <div className="flex items-center gap-1 text-red-600 text-xs">
                <AlertTriangle className="h-3 w-3" />
                <span>VENCIDO</span>
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Asignado:</span>
            <span className="text-sm text-gray-500">
              {new Date(assignment.assignedAt).toLocaleDateString()}
            </span>
          </div>
          
          {assignment.expiresAt && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Expira:</span>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-gray-400" />
                <span className={`text-sm ${isExpired ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                  {timeRemaining || 'Expirado'}
                </span>
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Estado:</span>
            <Badge className={getStatusColor(assignment.status)} variant="outline">
              {getStatusText(assignment.status)}
            </Badge>
          </div>

          <div className="flex gap-2 mt-4">
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={() => onRemove(assignment.courseId, assignment.studentId)}
              className="w-full"
            >
              Eliminar Asignación
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
