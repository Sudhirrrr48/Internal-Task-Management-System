import { useAppStore } from '@/store/useAppStore';

export const useUserRole = () => {
  const currentUser = useAppStore((state) => state.currentUser);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const isAuthChecking = useAppStore((state) => state.isAuthChecking);
  
  const loading = !hasHydrated || isAuthChecking;

  const isAdmin = currentUser?.role === 'Admin';
  const isManager = currentUser?.role === 'Manager';
  const isEmployee = currentUser?.role === 'Employee';

  return {
    user: currentUser,
    role: currentUser?.role || null,
    isAdmin,
    isManager,
    isEmployee,
    loading,
    isChecking: isAuthChecking,
    setCurrentUser,
  };
};
