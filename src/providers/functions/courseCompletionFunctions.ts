
import type { CourseCompletion, Course, User } from '@/contexts/types';

export const createCourseCompletionFunctions = (
  courseCompletions: CourseCompletion[],
  setCourseCompletions: React.Dispatch<React.SetStateAction<CourseCompletion[]>>,
  courses: Course[],
  users: User[]
) => {
  const completeCourse = (courseId: string, studentId: string, grade?: number) => {
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);

    const completion: CourseCompletion = {
      id: Date.now().toString(),
      courseId,
      studentId,
      completedAt: new Date(),
      grade: grade || 0,
      studentName: student?.name || 'Unknown Student',
      courseName: course?.title || 'Unknown Course',
      instructorId: course?.instructor || ''
    };
    setCourseCompletions(prev => [...prev, completion]);
  };

  const getCourseCompletions = (instructorId?: string, includeHidden?: boolean) => {
    let filteredCompletions = courseCompletions;

    if (instructorId) {
      filteredCompletions = filteredCompletions.filter(completion => completion.instructorId === instructorId);
    }

    if (!includeHidden) {
      filteredCompletions = filteredCompletions.filter(completion => !completion.hidden);
    }

    return filteredCompletions;
  };

  const deleteCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.filter(comp => comp.id !== id));
  };

  const hideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.map(comp => comp.id === id ? { ...comp, hidden: true } : comp));
  };

  const unhideCourseCompletion = (id: string) => {
    setCourseCompletions(prev => prev.map(comp => comp.id === id ? { ...comp, hidden: false } : comp));
  };

  const isStudentCourseCompleted = (studentId: string, courseId: string) => {
    return courseCompletions.some(comp => comp.studentId === studentId && comp.courseId === courseId);
  };

  const getStudentCourseCompletion = (studentId: string, courseId: string) => {
    return courseCompletions.find(comp => comp.studentId === studentId && comp.courseId === courseId);
  };

  const addCourseCompletion = (completionData: Omit<CourseCompletion, 'id'>) => {
    const newCompletion: CourseCompletion = {
      ...completionData,
      id: Date.now().toString(),
    };
    setCourseCompletions(prev => [...prev, newCompletion]);
    return newCompletion;
  };

  return {
    completeCourse,
    getCourseCompletions,
    deleteCourseCompletion,
    hideCourseCompletion,
    unhideCourseCompletion,
    isStudentCourseCompleted,
    getStudentCourseCompletion,
    addCourseCompletion,
  };
};
