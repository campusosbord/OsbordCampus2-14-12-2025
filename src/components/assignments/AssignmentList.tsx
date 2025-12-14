
import { Assignment } from "@/contexts/types";
import { AssignmentItemCompact } from "./AssignmentItemCompact";

interface AssignmentListProps {
  assignments: Assignment[];
  selectedAssignments: string[];
  onSelectAssignment: (assignmentId: string, checked: boolean) => void;
  onRemoveAssignment: (courseId: string, studentId: string) => void;
  onStatusChange?: (assignmentId: string, action: 'complete' | 'cancel' | 'reactivate') => void;
}

export const AssignmentList = ({ 
  assignments, 
  selectedAssignments,
  onSelectAssignment,
  onRemoveAssignment,
  onStatusChange 
}: AssignmentListProps) => {
  return (
    <div className="space-y-2 constrain-width">
      {assignments.map((assignment) => (
        <div key={assignment.id} className="constrain-width">
          <AssignmentItemCompact
            assignment={assignment}
            isSelected={selectedAssignments.includes(assignment.id)}
            onSelect={onSelectAssignment}
            onRemove={onRemoveAssignment}
            onStatusChange={onStatusChange}
          />
        </div>
      ))}
    </div>
  );
};
