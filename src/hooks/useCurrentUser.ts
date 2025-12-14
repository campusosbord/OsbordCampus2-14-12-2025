
import { useState } from 'react';
import { User, UserRole } from '@/contexts/types';

export const useCurrentUser = (initialUser: User | null = null) => {
  const [currentUser, setCurrentUser] = useState<User | null>(initialUser);

  const switchUserRole = (role: UserRole, updateUser: (id: string, updates: Partial<User>) => void) => {
    if (currentUser) {
      const newUser = { ...currentUser, role };
      setCurrentUser(newUser);
      updateUser(currentUser.id, { role });
    }
  };

  return {
    currentUser,
    setCurrentUser,
    switchUserRole,
  };
};
