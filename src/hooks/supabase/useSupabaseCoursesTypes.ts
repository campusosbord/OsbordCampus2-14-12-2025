
import { parseLocalDate } from '../utils/dateUtils';

// Tipos compatibles entre el contexto local y Supabase
export interface CourseFormData {
  title: string;
  description: string;
  instructor?: string;
  instructorName?: string;
  duration: string;
  category: string;
  coverImage?: string;
  published: boolean;
  passingGrade: number;
}

export interface LocalCourse {
  id: string;
  title: string;
  description: string;
  instructor: string;
  instructorName: string;
  duration: string;
  category: string;
  coverImage?: string;
  published: boolean;
  passingGrade: number;
  modules: any[];
  students: string[];
  createdAt: Date;
}

export const mapSupabaseCourseToLocal = (supabaseCourse: any): LocalCourse | null => {
  if (!supabaseCourse) return null;

  // Transform modules and their nested content
  const transformedModules = (supabaseCourse.modules || []).map((module: any) => ({
    ...module,
    order: module.order_index,
    lessons: (module.lessons || []).map((lesson: any) => ({
      ...lesson,
      order: lesson.order_index,
      videoUrl: lesson.video_url,
      imageUrl: lesson.image_url
    })),
    exams: (module.exams || []).map((exam: any) => ({
      ...exam,
      order: exam.order_index,
      maxAttempts: exam.max_attempts || 2,
      questions: (exam.questions || []).map((question: any) => ({
        ...question,
        correctAnswer: question.correct_answer,
        order: question.order_index
      }))
    })),
    liveClasses: (module.live_classes || []).map((liveClass: any) => ({
      id: liveClass.id,
      title: liveClass.title,
      description: liveClass.description || '',
      scheduledDate: parseLocalDate(liveClass.scheduled_date),
      scheduledTime: liveClass.scheduled_time,
      platform: liveClass.platform,
      meetingLink: liveClass.meeting_link,
      notes: liveClass.notes || '',
      customPlatformName: liveClass.custom_platform_name || '',
      courseId: liveClass.course_id,
      moduleId: liveClass.module_id,
      order: liveClass.order_index
    }))
  }));

  // Extract enrolled students from course assignments
  const enrolledStudents = (supabaseCourse.assignments || [])
    .filter((assignment: any) =>
      assignment.status === 'active' ||
      assignment.status === 'completed' ||
      (assignment.status === 'expired' && assignment.expires_at && new Date(assignment.expires_at) >= new Date())
    )
    .map((assignment: any) => assignment.student_id);

  console.log('👥 Enrolled students for course', supabaseCourse.title, ':', enrolledStudents);

  return {
    id: supabaseCourse.id,
    title: supabaseCourse.title || '',
    description: supabaseCourse.description || '',
    instructor: supabaseCourse.instructor_id || '', // CRITICAL: Use instructor_id from Supabase
    instructorName: supabaseCourse.instructor?.name || '',
    duration: supabaseCourse.duration || '1 días',
    category: supabaseCourse.category || '',
    coverImage: supabaseCourse.cover_image || '',
    published: supabaseCourse.published || false,
    passingGrade: supabaseCourse.passing_grade || 70,
    modules: transformedModules,
    students: enrolledStudents,
    createdAt: new Date(supabaseCourse.created_at),
  };
};

export const mapLocalCourseToSupabase = (localCourse: LocalCourse) => {
  return {
    title: localCourse.title,
    description: localCourse.description,
    duration: localCourse.duration,
    category: localCourse.category,
    cover_image: localCourse.coverImage,
    published: localCourse.published,
    passing_grade: localCourse.passingGrade,
  };
};

export const mapFormDataToSupabase = (formData: CourseFormData) => {
  return {
    title: formData.title,
    description: formData.description,
    duration: formData.duration,
    category: formData.category,
    cover_image: formData.coverImage,
    published: formData.published,
    passing_grade: formData.passingGrade,
  };
};
