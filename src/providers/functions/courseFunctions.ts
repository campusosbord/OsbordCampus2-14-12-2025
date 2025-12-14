
import type { Course } from '@/contexts/types';

export const createCourseFunctions = (
  courses: Course[],
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>
) => {
  const addCourse = (course: Omit<Course, 'id' | 'createdAt' | 'students'>) => {
    const newCourse: Course = {
      ...course,
      id: Date.now().toString(),
      createdAt: new Date(),
      students: []
    };
    setCourses(prev => [...prev, newCourse]);
  };

  const updateCourse = (id: string, updates: Partial<Course>) => {
    setCourses(prev => prev.map(course => course.id === id ? { ...course, ...updates } : course));
  };

  const deleteCourse = (id: string) => {
    setCourses(prev => prev.filter(course => course.id !== id));
  };

  return {
    addCourse,
    updateCourse,
    deleteCourse,
  };
};
