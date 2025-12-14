
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Calendar, User, CheckCircle, XCircle, Trash2, Eye } from "lucide-react";
import { CourseCompletion } from "@/contexts/LMSContext";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface CourseCompletionItemCompactProps {
  completion: CourseCompletion;
  isSelected: boolean;
  onSelect: (completionId: string, checked: boolean) => void;
  onHide: (completionId: string) => void;
  onUnhide: (completionId: string) => void;
  passingGrade: number;
  studentEmail?: string;
  canDelete: boolean;
}

export const CourseCompletionItemCompact = ({ 
  completion, 
  isSelected, 
  onSelect, 
  onHide, 
  onUnhide,
  passingGrade,
  studentEmail,
  canDelete
}: CourseCompletionItemCompactProps) => {
  const isApproved = completion.grade >= passingGrade;
  const statusText = isApproved ? 'Aprobado' : 'Reprobado';
  const statusColor = isApproved ? 'text-green-700' : 'text-red-700';
  const badgeColor = isApproved ? 'bg-green-100 text-green-800 border-green-300' : 'bg-red-100 text-red-800 border-red-300';
  const bgColor = completion.hidden ? 'bg-gray-50 opacity-60' : isApproved ? 'bg-green-50/50' : 'bg-red-50/50';

  return (
    <div className={`p-3 border rounded-md ${bgColor} transition-all hover:shadow-sm`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {canDelete && (
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelect(completion.id, checked as boolean)}
            />
          )}
          
          <div className="flex items-center gap-2 min-w-0">
            {isApproved ? (
              <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-medium text-sm truncate">{completion.courseName}</h4>
                {completion.hidden && (
                  <Badge variant="secondary" className="text-xs">Borrado</Badge>
                )}
              </div>
              <div className="text-xs text-gray-600 space-y-1">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {completion.studentName}
                  </span>
                  {studentEmail && (
                    <span className="text-gray-500 truncate">{studentEmail}</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDistanceToNow(completion.completedAt, { 
                      addSuffix: true,
                      locale: es 
                    })}
                  </span>
                  <span className={`font-semibold ${statusColor}`}>
                    {completion.grade}% (mín: {passingGrade}%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge className={`${badgeColor} text-xs`}>
            {statusText}
          </Badge>
          {canDelete && (
            <>
              {completion.hidden ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-8 w-8 p-0"
                  onClick={() => onUnhide(completion.id)}
                  title="Restaurar registro"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              ) : (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                      title="Borrar registro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Borrar Registro de Finalización</AlertDialogTitle>
                      <AlertDialogDescription>
                        ¿Estás seguro de que quieres borrar este registro de finalización del curso? 
                        Esta acción eliminará permanentemente el registro del estudiante.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => onHide(completion.id)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Borrar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
