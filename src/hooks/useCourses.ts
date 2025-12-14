import { useState } from 'react';
import { Course } from '@/contexts/types';

export const useCourses = (initialCourses: Course[] = []) => {
  const [courses, setCourses] = useState<Course[]>(initialCourses);

  const addCourse = (courseData: Omit<Course, 'id' | 'createdAt' | 'students'>) => {
    const courseId = Date.now().toString();
    const newCourse: Course = {
      ...courseData,
      id: courseId,
      students: [],
      createdAt: new Date(),
    };
    setCourses(prev => [...prev, newCourse]);
    return courseId; // Retornar el ID del curso creado
  };

  const updateCourse = (id: string, updates: Partial<Course>) => {
    console.log('Updating course in context:', id, updates);
    setCourses(prev => prev.map(course => 
      course.id === id ? { ...course, ...updates } : course
    ));
  };

  const deleteCourse = (id: string) => {
    setCourses(prev => prev.filter(course => course.id !== id));
  };

  const assignCourse = (courseId: string, studentId: string, expiresAt?: Date) => {
    setCourses(prev => prev.map(course => 
      course.id === courseId 
        ? { ...course, students: [...course.students, studentId] }
        : course
    ));
  };

  const unassignCourse = (courseId: string, studentId: string) => {
    setCourses(prev => prev.map(course => 
      course.id === courseId 
        ? { ...course, students: course.students.filter(id => id !== studentId) }
        : course
    ));
  };

  return {
    courses,
    setCourses,
    addCourse,
    updateCourse,
    deleteCourse,
    assignCourse,
    unassignCourse,
  };
};
