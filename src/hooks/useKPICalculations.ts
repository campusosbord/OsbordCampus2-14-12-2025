
import { useLMS } from "@/contexts/LMSContext";
import { User } from "@/contexts/LMSContext";

interface KPIData {
  completionRate: number;
  approvalRate: number;
  averageGrade: number;
  totalCompletions: number;
  activeAssignments: number;
  expiredAssignments: number;
  monthlyCompletions: number;
  averageCompletionTime: number;
  abandonmentRate: number;
}

export const useKPICalculations = (currentUser: User): KPIData => {
  const { 
    assignments, 
    getCourseCompletions, 
    courses 
  } = useLMS();

  // Get relevant data based on user role
  const relevantAssignments = currentUser.role === 'admin' 
    ? assignments 
    : assignments.filter(assignment => {
        const course = courses.find(c => c.id === assignment.courseId);
        return course?.instructor === currentUser.id;
      });

  const completions = currentUser.role === 'admin' 
    ? getCourseCompletions() 
    : getCourseCompletions(currentUser.id);

  // Calculate basic metrics
  const totalAssignments = relevantAssignments.length;
  const totalCompletions = completions.length;
  const activeAssignments = relevantAssignments.filter(a => a.status === 'active').length;
  const expiredAssignments = relevantAssignments.filter(a => a.status === 'expired').length;

  // Calculate completion rate
  const completionRate = totalAssignments > 0 ? (totalCompletions / totalAssignments) * 100 : 0;

  // Calculate approval rate
  const approvedCompletions = completions.filter(completion => {
    const course = courses.find(c => c.id === completion.courseId);
    const passingGrade = course?.passingGrade || 70;
    return completion.grade >= passingGrade;
  });
  const approvalRate = totalCompletions > 0 ? (approvedCompletions.length / totalCompletions) * 100 : 0;

  // Calculate average grade
  const averageGrade = totalCompletions > 0 
    ? completions.reduce((sum, completion) => sum + completion.grade, 0) / totalCompletions 
    : 0;

  // Calculate monthly completions (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const monthlyCompletions = completions.filter(
    completion => new Date(completion.completedAt) >= thirtyDaysAgo
  ).length;

  // Calculate average completion time
  const completionTimes = completions.map(completion => {
    const assignment = relevantAssignments.find(
      a => a.courseId === completion.courseId && a.studentId === completion.studentId
    );
    if (assignment) {
      const assignedDate = new Date(assignment.assignedAt);
      const completedDate = new Date(completion.completedAt);
      const diffTime = Math.abs(completedDate.getTime() - assignedDate.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Convert to days
    }
    return 0;
  }).filter(time => time > 0);

  const averageCompletionTime = completionTimes.length > 0 
    ? Math.round(completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length)
    : 0;

  // Calculate abandonment rate
  const abandonmentRate = totalAssignments > 0 ? (expiredAssignments / totalAssignments) * 100 : 0;

  return {
    completionRate,
    approvalRate,
    averageGrade,
    totalCompletions,
    activeAssignments,
    expiredAssignments,
    monthlyCompletions,
    averageCompletionTime,
    abandonmentRate
  };
};
