'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserRole } from '@/context/RoleContext';
import { LoadingScreen } from '@/components/LoadingScreen';

export default function Home() {
  const router = useRouter();
  const { user, loading } = useUserRole();

  useEffect(() => {
    if (!loading) {
      // If arriving with a Supabase invite token in URL hash (#access_token=...)
      const hasTokenInHash = typeof window !== 'undefined' && window.location.hash.includes('access_token');
      if (hasTokenInHash) {
        router.push('/auth/confirm');
        return;
      }

      // Always go to /login (role selection window) — never auto-enter dashboard
      // The login page is the entry point; useSupabaseAuth clears stale sessions
      router.push('/login');
    }
  }, [loading, router]);

  return <LoadingScreen message="Checking authentication..." />;
}
