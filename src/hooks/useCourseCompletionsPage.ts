
import { useState } from "react";
import { useLMS } from "@/contexts/LMSContext";
import { useCsvExport } from "./useCsvExport";
import { useToast } from "./use-toast";

export const useCourseCompletionsPage = () => {
  const { currentUser, getCourseCompletions, hideCourseCompletion, unhideCourseCompletion, courses, users } = useLMS();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompletions, setSelectedCompletions] = useState<string[]>([]);
  const [showHidden, setShowHidden] = useState(false);
  const [exportIncludeHidden, setExportIncludeHidden] = useState(false);
  const { exportToCsv, isExporting } = useCsvExport();
  const { toast } = useToast();

  // Determinar si el usuario actual puede borrar registros
  const canDelete = currentUser?.role === 'admin';

  const completions = currentUser?.role === 'admin' 
    ? getCourseCompletions(undefined, showHidden) 
    : getCourseCompletions(currentUser?.id, showHidden);

  const filteredCompletions = completions.filter(completion => {
    if (!searchTerm) return true;
    
    const student = users.find(u => u.id === completion.studentId);
    const course = courses.find(c => c.id === completion.courseId);
    const instructor = users.find(u => u.id === completion.instructorId);
    
    const searchLower = searchTerm.toLowerCase();
    
    return (
      completion.studentName.toLowerCase().includes(searchLower) ||
      completion.courseName.toLowerCase().includes(searchLower) ||
      student?.email.toLowerCase().includes(searchLower) ||
      student?.role.toLowerCase().includes(searchLower) ||
      instructor?.name.toLowerCase().includes(searchLower)
    );
  });

  const handleSelectCompletion = (completionId: string, checked: boolean) => {
    // Solo permitir selección si el usuario puede borrar
    if (!canDelete) return;
    
    if (checked) {
      setSelectedCompletions(prev => [...prev, completionId]);
    } else {
      setSelectedCompletions(prev => prev.filter(id => id !== completionId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    // Solo permitir selección masiva si el usuario puede borrar
    if (!canDelete) return;
    
    if (checked) {
      setSelectedCompletions(filteredCompletions.map(c => c.id));
    } else {
      setSelectedCompletions([]);
    }
  };

  const handleHideSelected = () => {
    // Solo ejecutar si el usuario puede borrar
    if (!canDelete) return;
    
    selectedCompletions.forEach(id => hideCourseCompletion(id));
    setSelectedCompletions([]);
  };

  const handleHideCompletion = (completionId: string) => {
    // Solo ejecutar si el usuario puede borrar
    if (!canDelete) return;
    
    hideCourseCompletion(completionId);
    setSelectedCompletions(prev => prev.filter(id => id !== completionId));
  };

  const handleUnhideCompletion = (completionId: string) => {
    // Solo ejecutar si el usuario puede borrar
    if (!canDelete) return;
    
    unhideCourseCompletion(completionId);
  };

  const handleExportCsv = async () => {
    try {
      const dataToExport = exportIncludeHidden ? completions : completions.filter(c => !c.hidden);
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `finalizaciones_cursos_${timestamp}.csv`;
      
      await exportToCsv(dataToExport, filename, exportIncludeHidden);
      
      toast({
        title: "Exportación exitosa",
        description: `Se exportaron ${dataToExport.length} registros a CSV`,
      });
    } catch (error) {
      toast({
        title: "Error en la exportación",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    }
  };

  const allSelected = canDelete && filteredCompletions.length > 0 && selectedCompletions.length === filteredCompletions.length;
  const someSelected = canDelete && selectedCompletions.length > 0;
  const visibleCompletions = showHidden ? filteredCompletions : filteredCompletions.filter(c => !c.hidden);
  const hiddenCount = completions.filter(c => c.hidden).length;

  return {
    // Data
    currentUser,
    completions,
    filteredCompletions,
    visibleCompletions,
    courses,
    users,
    hiddenCount,
    canDelete,
    
    // State
    searchTerm,
    selectedCompletions,
    showHidden,
    exportIncludeHidden,
    isExporting,
    allSelected,
    someSelected,
    
    // Handlers
    setSearchTerm,
    setShowHidden,
    setExportIncludeHidden,
    handleSelectCompletion,
    handleSelectAll,
    handleHideSelected,
    handleHideCompletion,
    handleUnhideCompletion,
    handleExportCsv
  };
};
