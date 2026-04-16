'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { useUserRole } from '@/context/RoleContext';
import { useSupabaseAuth } from '@/lib/useSupabaseAuth';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { LoadingScreen } from '@/components/LoadingScreen';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useUserRole();
  const isAuthChecking = useAppStore((state) => state.isAuthChecking);
  const { syncData } = useSupabaseSync(); // Fetch Supabase data → Zustand store
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthChecking) {
      if (!user) {
        router.push('/login');
      } else if (!user.name || user.name.trim() === '') {
        // User authenticated but hasn't set their name yet (just accepted invite)
        router.push('/complete-profile');
      }
    }
  }, [user, loading, isAuthChecking, router]);

  // Show full-page spinner ONLY during the very first load before we know if
  // the user is authenticated. Once a user exists, background token refreshes
  // (TOKEN_REFRESHED) must NOT blank the screen when switching tabs.
  const isInitialLoad = (loading || isAuthChecking) && !user;

  if (isInitialLoad) {
    return <LoadingScreen message="Reconnecting to workspace..." />;
  }

  // If auth check is done, no user, and not still loading → redirect handled above
  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
