
import { useEffect } from 'react';
import { Assignment } from '@/contexts/types';
import type { Notification as LMSNotification } from '@/contexts/types';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { createDemoUsers, createDemoCourses } from '@/contexts/demoData';
import { parseDateFields } from '@/hooks/utils/dateUtils';

interface InitializationHooks {
  setUsers: (users: any[]) => void;
  setCourses: (courses: any[]) => void;
  setAssignments: (assignments: Assignment[]) => void;
  setExamResults: (results: any[]) => void;
  setCurrentUser: (user: any) => void;
  setNotifications: (notifications: LMSNotification[]) => void;
  setCourseCompletions: (completions: any[]) => void;
}

export const useDataInitialization = (hooks: InitializationHooks) => {
  const { STORAGE_KEYS, loadFromStorage } = useLocalStorage();

  // Load data from localStorage on mount
  useEffect(() => {
    try {
      const savedUsers = loadFromStorage(STORAGE_KEYS.USERS);
      const savedCourses = loadFromStorage(STORAGE_KEYS.COURSES);
      const savedAssignments = loadFromStorage(STORAGE_KEYS.ASSIGNMENTS);
      const savedExamResults = loadFromStorage(STORAGE_KEYS.EXAM_RESULTS);
      const savedCurrentUser = loadFromStorage(STORAGE_KEYS.CURRENT_USER);
      const savedNotifications = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS);
      const savedCourseCompletions = loadFromStorage(STORAGE_KEYS.COURSE_COMPLETIONS);

      if (savedUsers && savedCourses && savedAssignments) {
        // Load existing data with proper date parsing
        const parsedUsers = savedUsers.map(parseDateFields);
        const parsedCourses = savedCourses.map(parseDateFields);
        const parsedAssignments = savedAssignments.map(parseDateFields);
        const parsedExamResults = (savedExamResults || []).map(parseDateFields);
        const parsedCurrentUser = savedCurrentUser ? parseDateFields(savedCurrentUser) : null;
        const parsedNotifications: LMSNotification[] = (savedNotifications || []).map(parseDateFields);
        const parsedCourseCompletions = (savedCourseCompletions || []).map(parseDateFields);

        console.log('📅 Parsed assignments with dates:', parsedAssignments.map(a => ({
          id: a.id,
          studentName: a.studentName,
          courseName: a.courseName,
          expiresAt: a.expiresAt,
          expiresAtType: typeof a.expiresAt,
          assignedAt: a.assignedAt,
          assignedAtType: typeof a.assignedAt
        })));

        hooks.setUsers(parsedUsers);
        hooks.setCourses(parsedCourses);
        hooks.setAssignments(parsedAssignments);
        hooks.setExamResults(parsedExamResults);
        if (parsedCurrentUser) {
          hooks.setCurrentUser(parsedCurrentUser);
        }
        hooks.setNotifications(parsedNotifications);
        hooks.setCourseCompletions(parsedCourseCompletions);

        console.log('✅ Data loaded from localStorage with proper date parsing');
      } else {
        // Initialize with demo data
        const demoUsers = createDemoUsers();
        const demoCourses = createDemoCourses();
        
        hooks.setUsers(demoUsers);
        hooks.setCurrentUser(demoUsers[0]); // Admin user
        hooks.setCourses(demoCourses);

        // Crear asignaciones de demo con fechas de expiración variadas
        const now = new Date();
        const demoAssignments: Assignment[] = [
          {
            id: '1',
            courseId: '1',
            studentId: '4',
            courseName: 'Introducción a la Programación',
            studentName: 'Ana López',
            assignedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000), // Asignado hace 1 día
            status: 'active',
            expiresAt: new Date(now.getTime() + 2 * 60 * 60 * 1000), // Expira en 2 horas (crítico)
            duration: 2,
            durationUnit: 'hours'
          },
          {
            id: '2',
            courseId: '2',
            studentId: '4',
            courseName: 'Matemáticas Avanzadas',
            studentName: 'Ana López',
            assignedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // Asignado hace 2 días
            status: 'active',
            expiresAt: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000), // Expira en 5 días
            duration: 7,
            durationUnit: 'days'
          },
          {
            id: '3',
            courseId: '1',
            studentId: '5',
            courseName: 'Introducción a la Programación',
            studentName: 'Carlos Rodríguez',
            assignedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000), // Asignado hace 12 horas
            status: 'active',
            expiresAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // Expira en 3 días
            duration: 4,
            durationUnit: 'days'
          },
          {
            id: '4',
            courseId: '2',
            studentId: '2', // Dr. María García como estudiante
            courseName: 'Matemáticas Avanzadas',
            studentName: 'Dr. María García',
            assignedAt: new Date(now.getTime() - 6 * 60 * 60 * 1000), // Asignado hace 6 horas
            status: 'active',
            expiresAt: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000), // Expira en 1 día (warning)
            duration: 1,
            durationUnit: 'days'
          }
        ];

        console.log('🎯 Creating demo assignments with proper Date objects:', demoAssignments.map(a => ({
          id: a.id,
          studentName: a.studentName,
          courseName: a.courseName,
          expiresAt: a.expiresAt.toISOString(),
          expiresAtType: typeof a.expiresAt,
          assignedAt: a.assignedAt.toISOString(),
          assignedAtType: typeof a.assignedAt
        })));

        hooks.setAssignments(demoAssignments);
        console.log('✅ Demo data initialized with timed assignments and proper Date objects');
      }
    } catch (error) {
      console.error('❌ Error loading data from localStorage:', error);
      // Fallback to demo data
      const demoUsers = createDemoUsers();
      const demoCourses = createDemoCourses();
      hooks.setUsers(demoUsers);
      hooks.setCurrentUser(demoUsers[0]);
      hooks.setCourses(demoCourses);
    }
  }, []);
};
