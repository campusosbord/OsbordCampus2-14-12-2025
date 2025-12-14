
import { useState } from 'react';
import { CourseCompletion } from '@/contexts/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const useCsvExport = () => {
  const [isExporting, setIsExporting] = useState(false);

  const exportToCsv = async (
    completions: CourseCompletion[], 
    filename: string = 'course_completions.csv',
    includeHidden: boolean = false
  ) => {
    setIsExporting(true);
    
    try {
      // Filter completions based on includeHidden parameter
      const filteredCompletions = includeHidden 
        ? completions 
        : completions.filter(c => !c.hidden);

      if (filteredCompletions.length === 0) {
        throw new Error('No hay datos para exportar');
      }

      // Define CSV headers
      const headers = [
        'ID',
        'Nombre del Estudiante',
        'Nombre del Curso',
        'Fecha de Finalización',
        'Calificación (%)',
        'Estado',
        'Oculto'
      ];

      // Convert completions to CSV rows
      const csvRows = filteredCompletions.map(completion => {
        const formattedDate = format(completion.completedAt, 'dd/MM/yyyy HH:mm', { locale: es });
        const status = completion.grade >= 70 ? 'Aprobado' : 'Reprobado'; // Assuming 70% is passing grade
        
        return [
          completion.id,
          `"${completion.studentName}"`,
          `"${completion.courseName}"`,
          formattedDate,
          completion.grade.toString(),
          status,
          completion.hidden ? 'Sí' : 'No'
        ].join(',');
      });

      // Combine headers and rows
      const csvContent = [headers.join(','), ...csvRows].join('\n');

      // Create and download the file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      console.log(`CSV export completed: ${filteredCompletions.length} records exported`);
      return true;
    } catch (error) {
      console.error('Error exporting CSV:', error);
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return {
    exportToCsv,
    isExporting
  };
};
