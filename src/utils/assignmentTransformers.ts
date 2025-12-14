
import { SupabaseAssignment } from '@/hooks/supabase/useSupabaseAssignments';
import { Assignment } from '@/contexts/LMSContext';

export const transformSupabaseAssignment = (supabaseAssignment: SupabaseAssignment): Assignment => {
  return {
    id: supabaseAssignment.id,
    courseId: supabaseAssignment.course_id,
    studentId: supabaseAssignment.student_id,
    courseName: supabaseAssignment.course?.title || 'Curso sin nombre',
    studentName: supabaseAssignment.student?.name || 'Estudiante sin nombre',
    assignedAt: new Date(supabaseAssignment.assigned_at || supabaseAssignment.created_at),
    status: supabaseAssignment.status,
    expiresAt: supabaseAssignment.expires_at ? new Date(supabaseAssignment.expires_at) : undefined,
    duration: supabaseAssignment.expires_at 
      ? Math.ceil((new Date(supabaseAssignment.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : undefined,
  };
};

export const transformSupabaseAssignments = (supabaseAssignments: SupabaseAssignment[]): Assignment[] => {
  return supabaseAssignments.map(transformSupabaseAssignment);
};
