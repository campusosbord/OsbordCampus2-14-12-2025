
import { useState } from 'react';
import { User, UserRole } from '@/contexts/types';

export const useUsers = (initialUsers: User[] = []) => {
  const [users, setUsers] = useState<User[]>(initialUsers);

  const addUser = (userData: Omit<User, 'id' | 'createdAt'>) => {
    const newUser: User = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    
    console.log('Creating new user:', {
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      hasPassword: !!newUser.password
    });
    
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    let updatedUser: User | undefined;
    setUsers(prev => prev.map(user => {
      if (user.id === id) {
        updatedUser = { ...user, ...updates };
        console.log('Updating user:', {
          id,
          changes: Object.keys(updates),
          hasPassword: !!updatedUser.password
        });
        return updatedUser;
      }
      return user;
    }));
    return updatedUser;
  };

  const deleteUser = (id: string) => {
    console.log('Deleting user:', id);
    setUsers(prev => prev.filter(user => user.id !== id));
  };

  const assignCourse = (courseId: string, studentId: string, expiresAt?: Date) => {
    setUsers(prev => prev.map(user => 
      user.id === studentId 
        ? { ...user, enrolledCourses: [...user.enrolledCourses, courseId] }
        : user
    ));
  };

  const unassignCourse = (courseId: string, studentId: string) => {
    setUsers(prev => prev.map(user => 
      user.id === studentId 
        ? { ...user, enrolledCourses: user.enrolledCourses.filter(id => id !== courseId) }
        : user
    ));
  };

  const switchUserRole = (userId: string) => {
    setUsers(prev => prev.map(user => {
      if (user.id === userId) {
        const newRole: UserRole = user.role === 'student' ? 'instructor' : 'student';
        console.log('Switching user role:', {
          userId,
          oldRole: user.role,
          newRole
        });
        return { ...user, role: newRole };
      }
      return user;
    }));
  };

  return {
    users,
    setUsers,
    addUser,
    updateUser,
    deleteUser,
    assignCourse,
    unassignCourse,
    switchUserRole,
  };
};
