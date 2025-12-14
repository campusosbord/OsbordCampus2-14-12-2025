
import { useState } from 'react';
import { Assignment, Course, User } from '@/contexts/types';
import { useProgressCleaner } from './assignments/useProgressCleaner';
import { useDateCalculator } from './assignments/useDateCalculator';
import { useAssignmentExpiry } from './assignments/useAssignmentExpiry';

export const useAssignments = (initialAssignments: Assignment[] = []) => {
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const { clearAllCourseProgress, clearProgressButKeepCompletion } = useProgressCleaner();
  const { calculateExpirationDate } = useDateCalculator();
  const { isAssignmentExpired, getRemainingTime, checkExpiredAssignments, isAssignmentExpiringSoon } = useAssignmentExpiry();

  const assignCourse = (
    courseId: string, 
    studentId: string, 
    courses: Course[], 
    users: User[], 
    setCourses: (courses: Course[]) => void, 
    setUsers: (users: User[]) => void,
    duration?: number,
    durationUnit?: string
  ) => {
    const course = courses.find(c => c.id === courseId);
    const student = users.find(u => u.id === studentId);
    
    if (course && student) {
      const existingAssignment = assignments.find(a => 
        a.courseId === courseId && 
        a.studentId === studentId && 
        a.status === 'active'
      );

      if (!existingAssignment) {
        // MANUAL ASSIGNMENT: Usar limpieza completa cuando se asigna manualmente
        console.log('🔄 Asignación manual - limpieza completa justificada');
        clearAllCourseProgress(studentId, courseId);

        if (!course.students.includes(studentId)) {
          setCourses(courses.map(c => 
            c.id === courseId 
              ? { ...c, students: [...c.students, studentId] }
              : c
          ));
        }

        if (!student.enrolledCourses.includes(courseId)) {
          setUsers(users.map(u => 
            u.id === studentId 
              ? { ...u, enrolledCourses: [...u.enrolledCourses, courseId] }
              : u
          ));
        }

        const now = new Date();
        const expiresAt = duration && durationUnit ? calculateExpirationDate(duration, durationUnit) : undefined;

        const newAssignment: Assignment = {
          id: Date.now().toString(),
          courseId,
          studentId,
          courseName: course.title,
          studentName: student.name,
          assignedAt: now,
          status: 'active',
          expiresAt,
          duration,
          durationUnit,
        };
        setAssignments(prev => [...prev, newAssignment]);

        console.log('Curso asignado con expiración:', {
          courseId,
          studentId,
          duration,
          durationUnit,
          expiresAt: expiresAt?.toISOString(),
        });
      }
    }
  };

  const unassignCourse = (assignmentId: string, courses: Course[], users: User[], setCourses: (courses: Course[]) => void, setUsers: (users: User[]) => void) => {
    const assignment = assignments.find(a => a.id === assignmentId);
    if (assignment) {
      // MANUAL UNASSIGNMENT: Usar limpieza completa cuando se desasigna manualmente
      console.log('🔄 Desasignación manual - limpieza completa justificada');
      clearAllCourseProgress(assignment.studentId, assignment.courseId);

      setCourses(courses.map(c => 
        c.id === assignment.courseId 
          ? { ...c, students: c.students.filter(s => s !== assignment.studentId) }
          : c
      ));

      setUsers(users.map(u => 
        u.id === assignment.studentId 
          ? { ...u, enrolledCourses: u.enrolledCourses.filter(c => c !== assignment.courseId) }
          : u
      ));

      setAssignments(prev => prev.filter(a => a.id !== assignmentId));
      
      console.log('Curso desasignado y progreso limpiado:', {
        courseId: assignment.courseId,
        studentId: assignment.studentId
      });
    }
  };

  // ENHANCED: More strict assignment expiry checking
  const isAssignmentExpiredForUser = (courseId: string, studentId: string) => {
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      (a.status === 'active' || a.status === 'expired')
    );
    
    console.log('🔍 Checking assignment expiry for user:', {
      courseId,
      studentId,
      assignment: assignment ? {
        id: assignment.id,
        status: assignment.status,
        expiresAt: assignment.expiresAt
      } : null
    });
    
    // If assignment status is already 'expired', return true immediately
    if (assignment && assignment.status === 'expired') {
      console.log('⏰ Assignment already marked as expired:', assignment.id);
      return true;
    }
    
    // Check if assignment has expired in real-time
    const expired = isAssignmentExpired(assignment);
    
    // If it has expired and status is still 'active', update it immediately
    if (expired && assignment && assignment.status === 'active') {
      console.log('⚡ Marking assignment as expired in real-time:', assignment.id);
      setAssignments(prev => prev.map(a => 
        a.id === assignment.id ? { ...a, status: 'expired' } : a
      ));
      
      // Force localStorage update for persistence
      const updatedAssignments = assignments.map(a => 
        a.id === assignment.id ? { ...a, status: 'expired' } : a
      );
      localStorage.setItem('lms_assignments', JSON.stringify(updatedAssignments));
    }
    
    return expired;
  };

  // NEW: Check if assignment is expiring soon
  const isAssignmentExpiringSoonForUser = (courseId: string, studentId: string, hoursThreshold: number = 24) => {
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      a.status === 'active'
    );
    
    return isAssignmentExpiringSoon(assignment, hoursThreshold);
  };

  const getAssignmentExpiry = (courseId: string, studentId: string) => {
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      (a.status === 'active' || a.status === 'expired')
    );
    
    return assignment?.expiresAt;
  };

  const getRemainingTimeForUser = (courseId: string, studentId: string) => {
    const assignment = assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      (a.status === 'active' || a.status === 'expired')
    );
    
    return getRemainingTime(assignment);
  };

  return {
    assignments,
    setAssignments,
    assignCourse,
    unassignCourse,
    checkExpiredAssignments: (courses: Course[], users: User[], setCourses: (courses: Course[]) => void, setUsers: (users: User[]) => void) => 
      checkExpiredAssignments(assignments, setAssignments),
    isAssignmentExpired: isAssignmentExpiredForUser,
    isAssignmentExpiringSoon: isAssignmentExpiringSoonForUser,
    getAssignmentExpiry,
    getRemainingTime: getRemainingTimeForUser,
    clearAllCourseProgress,
    clearProgressButKeepCompletion, // Exponer la nueva función
  };
};
