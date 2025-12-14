
import type { User } from '@/contexts/types';

export const createUserFunctions = (
  users: User[],
  setUsers: React.Dispatch<React.SetStateAction<User[]>>
) => {
  const addUser = (user: Omit<User, 'id' | 'createdAt'>) => {
    const newUser: User = {
      ...user,
      id: Date.now().toString(),
      createdAt: new Date(),
      enrolledCourses: user.enrolledCourses || []
    };
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(user => user.id === id ? { ...user, ...updates } : user));
    return users.find(u => u.id === id);
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(user => user.id !== id));
  };

  const switchUserRole = (userId: string) => {
    // Simple implementation for demo
  };

  return {
    addUser,
    updateUser,
    deleteUser,
    switchUserRole,
  };
};
