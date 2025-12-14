
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, BookOpen, FileText, HelpCircle, XCircle } from "lucide-react";

interface ValidationError {
  type: 'exam_no_questions' | 'missing_title' | 'missing_description' | 'exam_incomplete';
  message: string;
  moduleTitle?: string;
  examTitle?: string;
  details?: Array<{ message: string }>;
}

interface CourseValidationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  errors: ValidationError[];
}

export const CourseValidationDialog = ({
  isOpen,
  onClose,
  errors
}: CourseValidationDialogProps) => {
  const examErrors = errors.filter(error => error.type === 'exam_no_questions' || error.type === 'exam_incomplete');
  const basicErrors = errors.filter(error => error.type === 'missing_title' || error.type === 'missing_description');

  const getErrorIcon = (type: string) => {
    switch (type) {
      case 'exam_no_questions':
        return <HelpCircle className="h-4 w-4 text-orange-500" />;
      case 'exam_incomplete':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'missing_title':
      case 'missing_description':
        return <FileText className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <AlertDialogTitle>No se puede guardar el curso</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-left">
            Se encontraron los siguientes problemas que deben corregirse antes de guardar:
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 max-h-96 overflow-y-auto">
          {basicErrors.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-red-700">Información básica:</h4>
              {basicErrors.map((error, index) => (
                <div key={index} className="flex items-start gap-2 p-2 bg-red-50 rounded-md">
                  {getErrorIcon(error.type)}
                  <span className="text-sm text-red-700">{error.message}</span>
                </div>
              ))}
            </div>
          )}

          {examErrors.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-orange-700">Exámenes incompletos:</h4>
              <div className="p-3 bg-orange-50 rounded-md border-l-4 border-orange-400">
                <div className="flex items-start gap-2 mb-2">
                  <BookOpen className="h-4 w-4 text-orange-600 mt-0.5" />
                  <div className="text-sm text-orange-700">
                    <p className="font-medium mb-1">Los siguientes exámenes tienen problemas:</p>
                    <p className="text-xs text-orange-600 mb-2">
                      Los exámenes incompletos no son funcionales para los estudiantes y deben completarse o eliminarse.
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {examErrors.map((error, index) => (
                    <div key={index} className="bg-white p-2 rounded border border-orange-200">
                      <div className="flex items-start gap-2 text-sm">
                        {getErrorIcon(error.type)}
                        <div className="flex-1">
                          <span className="text-orange-700">
                            <span className="font-medium">{error.examTitle}</span>
                            {error.moduleTitle && (
                              <span className="text-orange-600"> (en {error.moduleTitle})</span>
                            )}
                          </span>
                          <p className="text-xs text-orange-600 mt-1">{error.message}</p>
                          {error.details && error.details.length > 0 && (
                            <div className="mt-2 pl-4 border-l-2 border-orange-200">
                              {error.details.slice(0, 3).map((detail, detailIndex) => (
                                <p key={detailIndex} className="text-xs text-orange-600 mb-1">
                                  • {detail.message}
                                </p>
                              ))}
                              {error.details.length > 3 && (
                                <p className="text-xs text-orange-500">
                                  ... y {error.details.length - 3} problema(s) más
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>
            Entendido, corregiré los problemas
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
