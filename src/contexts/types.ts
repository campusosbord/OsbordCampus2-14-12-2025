
export type UserRole = 'admin' | 'instructor' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  enrolledCourses?: string[]; // Made optional to work with Supabase users
  createdAt: Date;
  password?: string; // Optional password field for admin creation
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  type: 'text' | 'image' | 'video';
  content: string;
  videoUrl?: string;
  imageUrl?: string;
  duration: string;
  order: number;
}

export interface ExamQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'true_false';
  options?: string[];
  correctAnswer: string;
  points: number;
  order: number; // Changed from order to match the interface consistently
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  questions: ExamQuestion[];
  duration: string;
  order: number;
  maxAttempts?: number;
}

export interface LiveClass {
  id: string;
  title: string;
  description: string;
  moduleId: string;
  courseId: string;
  scheduledDate: Date;
  scheduledTime: string;
  platform: 'zoom' | 'google-meet' | 'discord' | 'other';
  customPlatformName?: string;
  meetingLink: string;
  notes?: string;
  order: number;
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  courseId: string;
  answers: Record<string, string>;
  score: number;
  percentage: number;
  completedAt: Date;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
  exams: Exam[];
  liveClasses: LiveClass[];
  order: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  instructorName: string;
  duration: string;
  category: string;
  coverImage?: string;
  thumbnail?: string;
  students: string[];
  modules: Module[];
  createdAt: Date;
  published: boolean;
  passingGrade: number;
}

export interface Assignment {
  id: string;
  courseId: string;
  studentId: string;
  courseName: string;
  studentName: string;
  assignedAt: Date;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  expiresAt?: Date;
  duration?: number; // Duration amount
  durationUnit?: string; // Duration unit: 'minutes', 'days', 'months'
}

export interface CourseCompletion {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  courseName: string;
  completedAt: Date;
  instructorId: string;
  grade: number;
  hidden?: boolean;
}

export interface Notification {
  id: string;
  type: 'course_completion' | 'assignment_created' | 'success' | 'warning' | 'info';
  title: string;
  message: string;
  recipientId: string;
  courseCompletionId?: string;
  assignmentId?: string;
  read: boolean;
  createdAt: Date;
  hidden?: boolean;
}
