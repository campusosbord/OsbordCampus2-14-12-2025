
import { useState, useMemo } from "react";
import { Assignment } from "@/contexts/types";

export const useAssignmentFilters = (assignments: Assignment[]) => {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [includeCancelled, setIncludeCancelled] = useState(false);

  const filteredAssignments = useMemo(() => {
    return assignments.filter(assignment => {
      // Filter by status
      const matchesStatus = filterStatus === 'all' || assignment.status === filterStatus;
      
      // Filter by search term
      const matchesSearch = !searchTerm || 
        assignment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.courseName.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Filter out cancelled assignments unless explicitly included
      const showCancelled = includeCancelled || assignment.status !== 'cancelled';
      
      return matchesStatus && matchesSearch && showCancelled;
    });
  }, [assignments, filterStatus, searchTerm, includeCancelled]);

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Activa';
      case 'completed': return 'Completada';
      case 'cancelled': return 'Cancelada';
      case 'expired': return 'Expirada';
      default: return status;
    }
  };

  const getStatusCounts = () => {
    const counts = {
      all: assignments.filter(a => a.status !== 'cancelled').length,
      active: assignments.filter(a => a.status === 'active').length,
      completed: assignments.filter(a => a.status === 'completed').length,
      expired: assignments.filter(a => a.status === 'expired').length,
      cancelled: assignments.filter(a => a.status === 'cancelled').length
    };
    return counts;
  };

  return {
    filterStatus,
    setFilterStatus,
    searchTerm,
    setSearchTerm,
    includeCancelled,
    setIncludeCancelled,
    filteredAssignments,
    getStatusText,
    getStatusCounts,
  };
};
