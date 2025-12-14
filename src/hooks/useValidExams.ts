
import { useMemo } from 'react';
import type { Module, Exam } from '@/contexts/LMSContext';

export const useValidExams = (modules: Module[]) => {
  const validExams = useMemo(() => {
    const allExams: Exam[] = [];
    
    modules.forEach(module => {
      if (module.exams) {
        // Solo incluir exámenes que tengan al menos una pregunta
        const validModuleExams = module.exams.filter(exam => 
          exam.questions && exam.questions.length > 0
        );
        allExams.push(...validModuleExams);
      }
    });
    
    return allExams;
  }, [modules]);

  const getTotalValidExams = () => validExams.length;
  
  const getValidExamsForModule = (moduleId: string) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module || !module.exams) return [];
    
    return module.exams.filter(exam => 
      exam.questions && exam.questions.length > 0
    );
  };

  const hasValidExams = (moduleId?: string) => {
    if (moduleId) {
      return getValidExamsForModule(moduleId).length > 0;
    }
    return validExams.length > 0;
  };

  return {
    validExams,
    getTotalValidExams,
    getValidExamsForModule,
    hasValidExams
  };
};
