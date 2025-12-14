
import { Assignment } from '@/contexts/types';

export const useAssignmentExpiry = () => {
  const isAssignmentExpired = (assignment: Assignment | undefined) => {
    if (!assignment || !assignment.expiresAt) return false;
    
    const now = new Date();
    const expiresAt = typeof assignment.expiresAt === 'string' 
      ? new Date(assignment.expiresAt) 
      : assignment.expiresAt;
    
    const expired = now > expiresAt;
    
    console.log('🔍 Checking assignment expiry:', {
      assignmentId: assignment.id,
      studentId: assignment.studentId,
      courseId: assignment.courseId,
      now: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      expired,
      timeDiff: now.getTime() - expiresAt.getTime()
    });
    
    return expired;
  };

  const getRemainingTime = (assignment: Assignment | undefined) => {
    if (!assignment || !assignment.expiresAt) return null;
    
    const now = new Date();
    const expiresAt = typeof assignment.expiresAt === 'string' 
      ? new Date(assignment.expiresAt) 
      : assignment.expiresAt;
    const timeRemaining = expiresAt.getTime() - now.getTime();
    
    if (timeRemaining <= 0) return { expired: true };
    
    const minutes = Math.floor(timeRemaining / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return { days, hours: hours % 24, minutes: minutes % 60, expired: false };
    } else if (hours > 0) {
      return { hours, minutes: minutes % 60, expired: false };
    } else {
      return { minutes, expired: false };
    }
  };

  const checkExpiredAssignments = (assignments: Assignment[], setAssignments: (assignments: Assignment[]) => void) => {
    const now = new Date();
    console.log('🔄 Starting assignment expiry check:', {
      totalAssignments: assignments.length,
      timestamp: now.toISOString()
    });

    const expiredAssignments = assignments.filter(a => {
      if (a.status !== 'active' || !a.expiresAt) return false;
      
      const expiresAt = typeof a.expiresAt === 'string' 
        ? new Date(a.expiresAt) 
        : a.expiresAt;
      
      const expired = now > expiresAt;
      
      if (expired) {
        console.log('⏰ Found expired assignment:', {
          id: a.id,
          courseId: a.courseId,
          studentId: a.studentId,
          courseName: a.courseName,
          studentName: a.studentName,
          expiresAt: expiresAt.toISOString(),
          currentTime: now.toISOString(),
          timeOverdue: now.getTime() - expiresAt.getTime()
        });
      }
      
      return expired;
    });

    if (expiredAssignments.length > 0) {
      console.log('🔥 Processing expired assignments:', {
        count: expiredAssignments.length,
        assignments: expiredAssignments.map(a => ({
          id: a.id,
          studentName: a.studentName,
          courseName: a.courseName
        }))
      });
      
      // ENHANCED: Mark assignments as expired without removing student enrollment
      // This ensures courses remain visible in the interface with expired status
      const updatedAssignments = assignments.map(a => 
        expiredAssignments.some(ea => ea.id === a.id) 
          ? { ...a, status: 'expired' as const }
          : a
      );
      
      setAssignments(updatedAssignments);

      // Force localStorage update
      localStorage.setItem('lms_assignments', JSON.stringify(updatedAssignments));
      
      console.log('✅ Assignment statuses updated - courses remain visible but marked as expired');
    } else {
      console.log('✅ No expired assignments found');
    }
  };

  // New function to check if assignment is expiring soon (within 24-48 hours)
  const isAssignmentExpiringSoon = (assignment: Assignment | undefined, hoursThreshold: number = 24) => {
    if (!assignment || !assignment.expiresAt) return false;
    
    const now = new Date();
    const expiresAt = typeof assignment.expiresAt === 'string' 
      ? new Date(assignment.expiresAt) 
      : assignment.expiresAt;
    const timeRemaining = expiresAt.getTime() - now.getTime();
    const hoursRemaining = timeRemaining / (1000 * 60 * 60);
    
    return hoursRemaining > 0 && hoursRemaining <= hoursThreshold;
  };

  return {
    isAssignmentExpired,
    getRemainingTime,
    checkExpiredAssignments,
    isAssignmentExpiringSoon,
  };
};
