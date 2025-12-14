import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Types for localStorage data
interface LocalStorageUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'student';
  avatar?: string;
  enrolledCourses: string[];
  createdAt: Date | string;
  password?: string;
}

interface LocalStorageCourse {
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
  modules: any[];
  createdAt: Date | string;
  published: boolean;
  passingGrade: number;
}

interface LocalStorageAssignment {
  id: string;
  courseId: string;
  studentId: string;
  courseName: string;
  studentName: string;
  assignedAt: Date | string;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  expiresAt?: Date | string;
  duration?: number;
  durationUnit?: string;
}

interface LocalStorageExamResult {
  id: string;
  examId: string;
  studentId: string;
  courseId: string;
  answers: Record<string, string>;
  score: number;
  percentage: number;
  completedAt: Date | string;
}

interface LocalStorageCourseCompletion {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  courseName: string;
  completedAt: Date | string;
  instructorId: string;
  grade: number;
  hidden?: boolean;
}

interface LocalStorageNotification {
  id: string;
  type: 'course_completion' | 'assignment_created' | 'success' | 'warning' | 'info';
  title: string;
  message: string;
  recipientId: string;
  courseCompletionId?: string;
  assignmentId?: string;
  read: boolean;
  createdAt: Date | string;
  hidden?: boolean;
}

const parseDate = (dateStr: Date | string): string => {
  if (typeof dateStr === 'string') {
    return new Date(dateStr).toISOString();
  }
  return dateStr.toISOString();
};

export const migrateDataFromLocalStorage = async (currentUserId: string) => {
  try {
    toast.info('Iniciando migración de datos...');

    // Get data from localStorage
    const users: LocalStorageUser[] = JSON.parse(localStorage.getItem('lms_users') || '[]');
    const courses: LocalStorageCourse[] = JSON.parse(localStorage.getItem('lms_courses') || '[]');
    const assignments: LocalStorageAssignment[] = JSON.parse(localStorage.getItem('lms_assignments') || '[]');
    const examResults: LocalStorageExamResult[] = JSON.parse(localStorage.getItem('lms_exam_results') || '[]');
    const courseCompletions: LocalStorageCourseCompletion[] = JSON.parse(localStorage.getItem('lms_course_completions') || '[]');
    const notifications: LocalStorageNotification[] = JSON.parse(localStorage.getItem('lms_notifications') || '[]');

    let migrationLog = {
      users: 0,
      courses: 0,
      assignments: 0,
      examResults: 0,
      courseCompletions: 0,
      notifications: 0,
      errors: [] as string[]
    };

    // Get current authenticated user email
    const { data: { user: authUser } } = await supabase.auth.getUser();
    const currentUserInLS = users.find(u => u.email === authUser?.email);
    
    // 1. Migrate Users (only if they don't exist)
    for (const user of users) {
      try {
        // Skip if this user is the current authenticated user (already exists in profiles)
        if (user.id === currentUserId || user.email === authUser?.email) {
          // Update current user's role if needed
          if (currentUserInLS && currentUserInLS.role !== 'student') {
            await supabase
              .from('profiles')
              .update({ role: currentUserInLS.role })
              .eq('id', currentUserId);
          }
          migrationLog.users++;
          continue;
        }

        // For other users, we need to create them through Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: user.email,
          password: user.password || 'temp123456', // Temporary password
          email_confirm: true,
          user_metadata: {
            name: user.name
          }
        });

        if (authError) {
          migrationLog.errors.push(`Error creating user ${user.email}: ${authError.message}`);
          continue;
        }

        // Update the profile with the correct role
        if (authData.user) {
          await supabase
            .from('profiles')
            .update({ 
              role: user.role,
              avatar: user.avatar 
            })
            .eq('id', authData.user.id);
        }

        migrationLog.users++;
      } catch (error) {
        migrationLog.errors.push(`Error migrating user ${user.email}: ${error}`);
      }
    }

    // Get all profiles to map old IDs to new IDs
    const { data: profiles } = await supabase.from('profiles').select('*');
    const userIdMap: Record<string, string> = {};
    
    for (const user of users) {
      const profile = profiles?.find(p => p.email === user.email);
      if (profile) {
        userIdMap[user.id] = profile.id;
      }
    }

    // 2. Migrate Courses
    for (const course of courses) {
      try {
        const instructorId = userIdMap[course.instructor];
        if (!instructorId) {
          migrationLog.errors.push(`Instructor not found for course ${course.title}`);
          continue;
        }

        const { data: courseData, error: courseError } = await supabase
          .from('courses')
          .insert({
            title: course.title,
            description: course.description,
            instructor_id: instructorId,
            duration: course.duration,
            category: course.category,
            cover_image: course.coverImage,
            thumbnail: course.thumbnail,
            published: course.published,
            passing_grade: course.passingGrade,
            created_at: parseDate(course.createdAt)
          })
          .select()
          .single();

        if (courseError) {
          migrationLog.errors.push(`Error creating course ${course.title}: ${courseError.message}`);
          continue;
        }

        // Migrate course modules, lessons, exams, etc.
        if (courseData && course.modules) {
          await migrateCourseContent(courseData.id, course.modules);
        }

        migrationLog.courses++;
      } catch (error) {
        migrationLog.errors.push(`Error migrating course ${course.title}: ${error}`);
      }
    }

    // 3. Migrate Course Assignments
    for (const assignment of assignments) {
      try {
        const studentId = userIdMap[assignment.studentId];
        const courseId = await getCourseIdByTitle(assignment.courseName);
        
        if (!studentId || !courseId) {
          migrationLog.errors.push(`Missing student or course for assignment ${assignment.id}`);
          continue;
        }

        await supabase
          .from('course_assignments')
          .insert({
            course_id: courseId,
            student_id: studentId,
            status: assignment.status,
            assigned_at: parseDate(assignment.assignedAt),
            expires_at: assignment.expiresAt ? parseDate(assignment.expiresAt) : null,
            duration_amount: assignment.duration,
            duration_unit: assignment.durationUnit
          });

        migrationLog.assignments++;
      } catch (error) {
        migrationLog.errors.push(`Error migrating assignment ${assignment.id}: ${error}`);
      }
    }

    // 4. Migrate Course Completions
    for (const completion of courseCompletions) {
      try {
        const studentId = userIdMap[completion.studentId];
        const courseId = await getCourseIdByTitle(completion.courseName);
        
        if (!studentId || !courseId) {
          migrationLog.errors.push(`Missing student or course for completion ${completion.id}`);
          continue;
        }

        await supabase
          .from('course_completions')
          .insert({
            course_id: courseId,
            student_id: studentId,
            completed_at: parseDate(completion.completedAt),
            final_grade: completion.grade,
            hidden: completion.hidden || false
          });

        migrationLog.courseCompletions++;
      } catch (error) {
        migrationLog.errors.push(`Error migrating completion ${completion.id}: ${error}`);
      }
    }

    // 5. Migrate Notifications
    for (const notification of notifications) {
      try {
        const recipientId = userIdMap[notification.recipientId];
        
        if (!recipientId) {
          migrationLog.errors.push(`Recipient not found for notification ${notification.id}`);
          continue;
        }

        await supabase
          .from('notifications')
          .insert({
            recipient_id: recipientId,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            read: notification.read,
            hidden: notification.hidden || false,
            created_at: parseDate(notification.createdAt)
          });

        migrationLog.notifications++;
      } catch (error) {
        migrationLog.errors.push(`Error migrating notification ${notification.id}: ${error}`);
      }
    }

    // Clear localStorage after successful migration
    if (migrationLog.errors.length === 0) {
      localStorage.removeItem('lms_users');
      localStorage.removeItem('lms_courses');
      localStorage.removeItem('lms_assignments');
      localStorage.removeItem('lms_exam_results');
      localStorage.removeItem('lms_course_completions');
      localStorage.removeItem('lms_notifications');
      localStorage.removeItem('lms_current_user');
    }

    toast.success(`Migración completada: ${migrationLog.users} usuarios, ${migrationLog.courses} cursos, ${migrationLog.assignments} asignaciones`);
    
    if (migrationLog.errors.length > 0) {
      console.warn('Migration errors:', migrationLog.errors);
      toast.warning(`${migrationLog.errors.length} errores durante la migración. Ver consola para detalles.`);
    }

    return migrationLog;
    
  } catch (error) {
    console.error('Migration failed:', error);
    toast.error('Error durante la migración de datos');
    throw error;
  }
};

const migrateCourseContent = async (courseId: string, modules: any[]) => {
  for (const module of modules) {
    try {
      const { data: moduleData } = await supabase
        .from('modules')
        .insert({
          course_id: courseId,
          title: module.title,
          description: module.description,
          order_index: module.order
        })
        .select()
        .single();

      if (moduleData) {
        // Migrate lessons
        if (module.lessons) {
          for (const lesson of module.lessons) {
            await supabase
              .from('lessons')
              .insert({
                module_id: moduleData.id,
                title: lesson.title,
                description: lesson.description,
                type: lesson.type,
                content: lesson.content,
                video_url: lesson.videoUrl,
                image_url: lesson.imageUrl,
                duration: lesson.duration,
                order_index: lesson.order
              });
          }
        }

        // Migrate exams
        if (module.exams) {
          for (const exam of module.exams) {
            const { data: examData } = await supabase
              .from('exams')
              .insert({
                module_id: moduleData.id,
                title: exam.title,
                description: exam.description,
                duration: exam.duration,
                max_attempts: exam.maxAttempts || 3,
                order_index: exam.order
              })
              .select()
              .single();

            // Migrate exam questions
            if (examData && exam.questions) {
              for (const question of exam.questions) {
                await supabase
                  .from('exam_questions')
                  .insert({
                    exam_id: examData.id,
                    question: question.question,
                    type: question.type,
                    options: question.options,
                    correct_answer: question.correctAnswer,
                    points: question.points,
                    order_index: 0
                  });
              }
            }
          }
        }

        // Migrate live classes
        if (module.liveClasses) {
          for (const liveClass of module.liveClasses) {
            await supabase
              .from('live_classes')
              .insert({
                module_id: moduleData.id,
                course_id: courseId,
                title: liveClass.title,
                description: liveClass.description,
                scheduled_date: liveClass.scheduledDate,
                scheduled_time: liveClass.scheduledTime,
                platform: liveClass.platform,
                custom_platform_name: liveClass.customPlatformName,
                meeting_link: liveClass.meetingLink,
                notes: liveClass.notes,
                order_index: liveClass.order
              });
          }
        }
      }
    } catch (error) {
      console.error(`Error migrating module ${module.title}:`, error);
    }
  }
};

const getCourseIdByTitle = async (title: string): Promise<string | null> => {
  try {
    const { data } = await supabase
      .from('courses')
      .select('id')
      .eq('title', title)
      .single();
    
    return data?.id || null;
  } catch {
    return null;
  }
};

export const checkForLocalStorageData = () => {
  const hasUsers = localStorage.getItem('lms_users');
  const hasCourses = localStorage.getItem('lms_courses');
  const hasAssignments = localStorage.getItem('lms_assignments');
  
  return !!(hasUsers || hasCourses || hasAssignments);
};