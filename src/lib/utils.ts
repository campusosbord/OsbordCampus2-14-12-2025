
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date | undefined | null): string {
  if (!date) return 'No registrado';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString();
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Fecha inválida';
  }
}

// Updated utility functions for assignment management - now handles both local and Supabase data
export function getUserExpiredAssignments(userId: string, assignments: any[]) {
  const now = new Date();
  return assignments.filter(a => {
    // Handle both local and Supabase data formats
    const studentId = a.student_id || a.studentId;
    const expiresAt = a.expires_at || a.expiresAt;
    
    return studentId === userId && 
           a.status === 'active' && 
           expiresAt && 
           now > new Date(expiresAt);
  });
}

export function getUserExpiringSoonAssignments(userId: string, assignments: any[], hoursThreshold: number = 24) {
  const now = new Date();
  return assignments.filter(a => {
    // Handle both local and Supabase data formats
    const studentId = a.student_id || a.studentId;
    const expiresAt = a.expires_at || a.expiresAt;
    
    if (studentId !== userId || a.status !== 'active' || !expiresAt) return false;
    
    const timeRemaining = new Date(expiresAt).getTime() - now.getTime();
    const hoursRemaining = timeRemaining / (1000 * 60 * 60);
    
    return hoursRemaining > 0 && hoursRemaining <= hoursThreshold;
  });
}

export function isAssignmentExpiringSoon(assignment: any, hoursThreshold: number = 24): boolean {
  if (!assignment) return false;
  
  // Handle both local and Supabase data formats
  const expiresAt = assignment.expires_at || assignment.expiresAt;
  if (!expiresAt) return false;
  
  const now = new Date();
  const timeRemaining = new Date(expiresAt).getTime() - now.getTime();
  const hoursRemaining = timeRemaining / (1000 * 60 * 60);
  
  return hoursRemaining > 0 && hoursRemaining <= hoursThreshold;
}

export function formatTimeRemaining(expiresAt: Date | string | null): string | null {
  if (!expiresAt) return null;
  
  const now = new Date();
  const expiry = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
  const timeRemaining = expiry.getTime() - now.getTime();
  
  if (timeRemaining <= 0) return 'Expirado';
  
  const totalMinutes = Math.floor(timeRemaining / (1000 * 60));
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  
  if (totalDays > 0) {
    return `${totalDays}d ${totalHours % 24}h`;
  } else if (totalHours > 0) {
    return `${totalHours}h ${totalMinutes % 60}m`;
  } else if (totalMinutes > 0) {
    return `${totalMinutes}m`;
  } else {
    return 'Menos de 1m';
  }
}
