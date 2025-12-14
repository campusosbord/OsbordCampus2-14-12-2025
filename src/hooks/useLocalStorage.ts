
import { useEffect } from 'react';

const STORAGE_KEYS = {
  USERS: 'lms_users',
  COURSES: 'lms_courses',
  ASSIGNMENTS: 'lms_assignments',
  EXAM_RESULTS: 'lms_exam_results',
  CURRENT_USER: 'lms_current_user',
  NOTIFICATIONS: 'lms_notifications',
  COURSE_COMPLETIONS: 'lms_course_completions'
};

export const useLocalStorage = () => {
  // Save data to localStorage whenever it changes
  const saveToStorage = (key: string, data: any) => {
    if (data && (Array.isArray(data) ? data.length > 0 : true)) {
      localStorage.setItem(key, JSON.stringify(data));
    }
  };

  const loadFromStorage = (key: string) => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error(`Error loading ${key} from localStorage:`, error);
      return null;
    }
  };

  return {
    STORAGE_KEYS,
    saveToStorage,
    loadFromStorage,
  };
};
