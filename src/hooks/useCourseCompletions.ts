
import { useState } from 'react';

export interface CourseCompletion {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  courseName: string;
  completedAt: Date;
  instructorId: string;
  grade: number; // Add grade field
  hidden?: boolean;
}

export const useCourseCompletions = () => {
  const [courseCompletions, setCourseCompletions] = useState<CourseCompletion[]>([]);

  const completeCourse = (courseId: string, studentId: string, grade: number = 0) => {
    const existingCompletion = courseCompletions.find(
      c => c.courseId === courseId && c.studentId === studentId
    );

    if (!existingCompletion) {
      const newCompletion: CourseCompletion = {
        id: Date.now().toString(),
        courseId,
        studentId,
        studentName: '', // Will be filled by the caller
        courseName: '', // Will be filled by the caller
        instructorId: '', // Will be filled by the caller
        completedAt: new Date(),
        grade: grade,
        hidden: false
      };

      setCourseCompletions(prev => [...prev, newCompletion]);
      console.log(`Course completed: ${courseId} by student ${studentId} with grade ${grade}%`);
      return newCompletion;
    }
    return existingCompletion;
  };

  const deleteCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.filter(completion => completion.id !== id));
    
    // Also remove from localStorage if it exists
    const completionToDelete = courseCompletions.find(c => c.id === id);
    if (completionToDelete) {
      const completionStorageKey = `course_completion_${completionToDelete.studentId}_${completionToDelete.courseId}`;
      localStorage.removeItem(completionStorageKey);
    }
    
    console.log(`Course completion deleted: ${id}`);
  };

  const hideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => 
      prev.map(completion => 
        completion.id === id 
          ? { ...completion, hidden: true }
          : completion
      )
    );
    console.log(`Course completion hidden: ${id}`);
  };

  const unhideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => 
      prev.map(completion => 
        completion.id === id 
          ? { ...completion, hidden: false }
          : completion
      )
    );
    console.log(`Course completion unhidden: ${id}`);
  };

  const isStudentCourseCompleted = (studentId: string, courseId: string): boolean => {
    // Check localStorage first for more reliable completion status
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    const storedCompletion = localStorage.getItem(completionStorageKey);
    
    if (storedCompletion) {
      try {
        const completion = JSON.parse(storedCompletion);
        return !!completion;
      } catch (e) {
        console.error('Error parsing stored completion:', e);
      }
    }
    
    // Fallback to in-memory completions
    return courseCompletions.some(
      completion => completion.studentId === studentId && completion.courseId === courseId
    );
  };

  const getStudentCourseCompletion = (studentId: string, courseId: string): CourseCompletion | undefined => {
    // Check localStorage first
    const completionStorageKey = `course_completion_${studentId}_${courseId}`;
    const storedCompletion = localStorage.getItem(completionStorageKey);
    
    if (storedCompletion) {
      try {
        const completion = JSON.parse(storedCompletion);
        return {
          ...completion,
          completedAt: new Date(completion.completedAt)
        };
      } catch (e) {
        console.error('Error parsing stored completion:', e);
      }
    }
    
    // Fallback to in-memory completions
    return courseCompletions.find(
      completion => completion.studentId === studentId && completion.courseId === courseId
    );
  };

  const getCourseCompletions = (instructorId?: string, includeHidden: boolean = false): CourseCompletion[] => {
    let filteredCompletions = courseCompletions;
    
    if (instructorId) {
      filteredCompletions = filteredCompletions.filter(completion => completion.instructorId === instructorId);
    }
    
    if (!includeHidden) {
      filteredCompletions = filteredCompletions.filter(completion => !completion.hidden);
    }
    
    return filteredCompletions;
  };

  const addCourseCompletion = (completionData: Omit<CourseCompletion, 'id'>) => {
    const newCompletion: CourseCompletion = {
      ...completionData,
      id: Date.now().toString(),
    };
    setCourseCompletions(prev => [...prev, newCompletion]);
    
    // Also store in localStorage for persistence
    const completionStorageKey = `course_completion_${completionData.studentId}_${completionData.courseId}`;
    localStorage.setItem(completionStorageKey, JSON.stringify({
      ...completionData,
      completedAt: completionData.completedAt.toISOString()
    }));
    
    return newCompletion;
  };

  return {
    courseCompletions,
    setCourseCompletions,
    completeCourse,
    deleteCourseCompletion,
    hideCourseCompletion,
    unhideCourseCompletion,
    isStudentCourseCompleted,
    getStudentCourseCompletion,
    getCourseCompletions,
    addCourseCompletion
  };
};
