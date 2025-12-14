
import { useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';

interface DataPersistenceHooks {
  users: any[];
  courses: any[];
  assignments: any[];
  examResults: any[];
  currentUser: any;
  notifications: any[];
  courseCompletions: any[];
}

export const useDataPersistence = (hooks: DataPersistenceHooks) => {
  const { STORAGE_KEYS, saveToStorage } = useLocalStorage();

  // Save data to localStorage whenever it changes
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.USERS, hooks.users);
  }, [hooks.users, saveToStorage, STORAGE_KEYS.USERS]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.COURSES, hooks.courses);
  }, [hooks.courses, saveToStorage, STORAGE_KEYS.COURSES]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ASSIGNMENTS, hooks.assignments);
  }, [hooks.assignments, saveToStorage, STORAGE_KEYS.ASSIGNMENTS]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.EXAM_RESULTS, hooks.examResults);
  }, [hooks.examResults, saveToStorage, STORAGE_KEYS.EXAM_RESULTS]);

  useEffect(() => {
    if (hooks.currentUser) {
      saveToStorage(STORAGE_KEYS.CURRENT_USER, hooks.currentUser);
    }
  }, [hooks.currentUser, saveToStorage, STORAGE_KEYS.CURRENT_USER]);

  useEffect(() => {
    saveToStorage('lms_notifications', hooks.notifications);
  }, [hooks.notifications, saveToStorage]);

  useEffect(() => {
    saveToStorage('lms_course_completions', hooks.courseCompletions);
  }, [hooks.courseCompletions, saveToStorage]);
};
