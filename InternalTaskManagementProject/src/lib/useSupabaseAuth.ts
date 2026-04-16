'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAppStore, UserProfile, UserRole } from '@/store/useAppStore';

/**
 * Hook that bridges Supabase Auth with the Zustand store.
 * Handles profile fetching, auto-creation, and global auth checking state.
 */
export function useSupabaseAuth() {
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setAuthChecking = useAppStore((state) => state.setAuthChecking);
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const pathname = usePathname();

  useEffect(() => {
    // Wait for Zustand to load from localStorage first
    if (!hasHydrated) return;

    // If Supabase isn't configured (no env vars), we are in mock/demo mode
    if (!isSupabaseConfigured) {
      setAuthChecking(false);
      return;
    }

    /**
     * Helper to sync a Supabase session's profile to the global store
     */
    const syncProfile = async (user: any) => {
      if (!user) return null;

      try {
        // 1. Fetch existing profile
        let { data: profile, error } = await supabase
          .from('profiles')
          .select('id, email, full_name, role, workspace_id, avatar_url')
          .eq('id', user.id)
          .single();

        // 2. Auto-create profile if missing
        if (!profile || error) {
          const { data: workspaces } = await supabase.from('workspaces').select('id').limit(1);
          const defaultWorkspaceId = workspaces?.[0]?.id || 'cfd63d51-e17a-4b70-8c02-157fae18d386';

          const newProfile = {
            id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name || null,
            role: 'Employee', // Default auto-created role
            workspace_id: defaultWorkspaceId,
          };

          const { data: createdProfile } = await supabase
            .from('profiles')
            .upsert(newProfile)
            .select()
            .single();

          profile = createdProfile;
        }

        // 3. Update global store relying strictly on the DB profile
        if (profile) {
          const userProfile: UserProfile = {
            id: profile.id,
            name: profile.full_name || '',
            email: profile.email,
            role: (profile.role as UserRole) || 'Employee',
            avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`,
            workspaceId: profile.workspace_id,
            status: (profile as any).status || 'active',
            createdAt: (profile as any).created_at || new Date().toISOString(),
          };

          setCurrentUser(userProfile);
          return userProfile;
        }
      } catch (err) {
        console.error('Profile sync error:', err);
      }
      return null;
    };

    const initializeAuth = async () => {
      setAuthChecking(true);
      try {
        // Don't interfere with invite acceptance pages — they manage their own session
        if (pathname?.startsWith('/complete-profile') || pathname?.startsWith('/auth/confirm')) {
          return;
        }
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await syncProfile(session.user);
        } else {
          // ⚠️ No active Supabase session → clear any stale persisted user from localStorage
          // This ensures the app always shows the role selection screen after a fresh start
          setCurrentUser(null);
        }
      } finally {
        setAuthChecking(false);
      }
    };

    initializeAuth();

    // Listen for real-time auth changes (Sign-in, Token refresh, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // ⚠️ Don't update currentUser on invite acceptance pages
        if (pathname?.startsWith('/complete-profile') || pathname?.startsWith('/auth/confirm')) {
          setAuthChecking(false);
          return;
        }

        if (event === 'SIGNED_IN' && session?.user) {
          // Full auth check on explicit sign-in — show loading
          setAuthChecking(true);
          try {
            await syncProfile(session.user);
          } finally {
            setAuthChecking(false);
          }
        } else if ((event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session?.user) {
          // Silent background refresh — do NOT call setAuthChecking(true)
          // This prevents the full-page spinner when the user switches browser tabs
          await syncProfile(session.user);
        } else if (event === 'SIGNED_OUT') {
          setCurrentUser(null);
          setAuthChecking(false);
        } else {
          setAuthChecking(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [hasHydrated, setAuthChecking, setCurrentUser]);

  return {};
}
