'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { 
  ShieldCheck, 
  ArrowRight,
  User as UserIcon,
  Users,
  Briefcase,
  Loader2,
  Sparkles,
  ArrowLeft,
  Lock,
  Mail,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAppStore, UserProfile, UserRole } from '@/store/useAppStore';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';

// We no longer use hardcoded ADMIN_PROFILE or MANAGER_PROFILE.
// Instead, we fetch them dynamically from the 'profiles' table.

// Steps for Admin/Manager: roles → users → password
// Steps for Employee: roles → employee-login (direct email+password form)
type Step = 'roles' | 'users' | 'password' | 'employee-login';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const [step, setStep] = useState<Step>('roles');
  const [selectedRole, setSelectedRole] = useState<'Admin' | 'Manager' | 'Employee' | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  // Shared password state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Employee direct login
  const [employeeEmail, setEmployeeEmail] = useState('');

  // Dynamic profiles for Admin/Manager
  const [availableProfiles, setAvailableProfiles] = useState<UserProfile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(false);

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Handle Invitation/Activation Redirects
  useEffect(() => {
    const roleParam = searchParams.get('role') as UserRole | null;
    const nameParam = searchParams.get('name');

    if (roleParam === 'Employee' || roleParam === 'Manager' || roleParam === 'Admin') {
      setSelectedRole(roleParam);
      if (roleParam === 'Employee') {
        setStep('employee-login');
      } else {
        setStep('users');
      }
    }

    if (nameParam) {
      toast(`Welcome, ${nameParam}! Please log in with your new password.`, {
        icon: <Sparkles className="w-4 h-4 text-primary" />,
        duration: 8000,
      });
    }
  }, [searchParams]);

  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setAuthChecking = useAppStore((state) => state.setAuthChecking);
  const currentUser = useAppStore((state) => state.currentUser);

  // Only redirect away from login if user is set AND we know the session is fresh
  // (This happens after a successful login in the same session, not from localStorage)


  // Focus password/email field when the step changes
  useEffect(() => {
    if (step === 'password' || step === 'employee-login') {
      setTimeout(() => passwordInputRef.current?.focus(), 100);
    }
  }, [step]);

  const handleRoleSelect = async (role: 'Admin' | 'Manager' | 'Employee') => {
    setSelectedRole(role);
    setPassword('');
    setShowPassword(false);

    if (role === 'Employee') {
      setEmployeeEmail('');
      setStep('employee-login');
    } else {
      setStep('users');
      // Fetch real-time profiles for this role
      setProfilesLoading(true);
      try {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', role)
          .eq('status', 'active');
        
        if (data) {
          setAvailableProfiles(data.map((p: any) => ({
            id: p.id,
            name: p.full_name || 'User',
            email: p.email,
            role: p.role,
            avatar: p.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.email}`,
            workspaceId: p.workspace_id,
            status: p.status,
            createdAt: p.created_at
          })));
        }
      } finally {
        setProfilesLoading(false);
      }
    }
  };

  const handleUserSelect = (user: UserProfile) => {
    setSelectedUser(user);
    setPassword('');
    setShowPassword(false);
    setStep('password');
  };

  // Shared Supabase auth handler: used for Admin, Manager
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || !selectedUser) return;

    setLoading(true);
    setAuthChecking(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: selectedUser.email,
        password,
      });

      if (error) {
        // Generic message — never reveal why it failed
        throw new Error('INVALID_CREDENTIALS');
      }

      // Fetch profile and verify the role matches what was selected
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, workspace_id, status, created_at, avatar_url')
        .eq('id', data.user.id)
        .single();

      // Role guard: reject if DB role doesn't match the role chosen in UI
      if (!profile || profile.role !== selectedUser.role) {
        await supabase.auth.signOut();
        throw new Error('INVALID_CREDENTIALS');
      }

      const userProfile: UserProfile = {
        id: profile.id,
        name: profile.full_name || selectedUser.name,
        email: profile.email,
        role: profile.role as UserRole,
        avatar: (profile as any).avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`,
        workspaceId: profile.workspace_id || selectedUser.workspaceId,
        status: (profile as any).status || 'active',
        createdAt: (profile as any).created_at || new Date().toISOString(),
      };

      setCurrentUser(userProfile);
      toast.success(`Welcome back, ${userProfile.name}!`);
      router.push('/dashboard');
    } catch (err: any) {
      await supabase.auth.signOut(); // Ensure no stale session
      toast.error('Email or password is incorrect.');
      setPassword('');
      passwordInputRef.current?.focus();
    } finally {
      setLoading(false);
      setAuthChecking(false);
    }
  };

  // Employee direct email+password login
  const handleEmployeeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeEmail || !password) return;

    setLoading(true);
    setAuthChecking(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: employeeEmail,
        password,
      });

      // Any Supabase auth error (wrong email, wrong password) → generic message
      if (error) {
        throw new Error('INVALID_CREDENTIALS');
      }

      // Strictly verify the authenticated account is an Employee
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, workspace_id, status, created_at, avatar_url')
        .eq('id', data.user.id)
        .single();

      // If no profile found OR role is not Employee → reject silently with generic error
      if (!profile || profile.role !== 'Employee') {
        await supabase.auth.signOut(); // Never leave a session open
        throw new Error('INVALID_CREDENTIALS');
      }

      const userProfile: UserProfile = {
        id: profile.id,
        name: profile.full_name || '',
        email: profile.email,
        role: 'Employee',
        avatar: (profile as any).avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`,
        workspaceId: profile.workspace_id || '',
        status: (profile as any).status || 'active',
        createdAt: (profile as any).created_at || new Date().toISOString(),
      };

      if (!userProfile.name) {
        // Redirect to setup if name is missing
        router.push('/complete-profile');
        return;
      }

      setCurrentUser(userProfile);
      toast.success(`Welcome back, ${userProfile.name}!`);
      router.push('/dashboard');
    } catch (err: any) {
      await supabase.auth.signOut(); // Always clean up session on any error
      toast.error('Email or password is incorrect.');
      setPassword('');
    } finally {
      setLoading(false);
      setAuthChecking(false);
    }
  };

  const goBack = () => {
    if (step === 'password') {
      setStep('users');
      setSelectedUser(null);
      setPassword('');
    } else if (step === 'users' || step === 'employee-login') {
      setStep('roles');
      setSelectedRole(null);
      setPassword('');
      setEmployeeEmail('');
    }
  };

  const roleIcon =
    selectedRole === 'Admin' ? <ShieldCheck className="w-8 h-8 text-white" /> :
    selectedRole === 'Manager' ? <Briefcase className="w-8 h-8 text-white" /> :
    selectedRole === 'Employee' ? <Users className="w-8 h-8 text-white" /> :
    <UserIcon className="w-8 h-8 text-white" />;

  const badgeLabel =
    step === 'employee-login' ? 'Employee Login' :
    step === 'password' && selectedUser ? `${selectedRole} Login` :
    selectedRole ? `${selectedRole} Access` :
    'Access Control';

  const subtitle =
    step === 'employee-login' ? 'Enter your email and password' :
    step === 'password' && selectedUser ? `Enter password for ${selectedUser.name}` :
    step === 'users' && selectedRole ? `Select a${selectedRole === 'Admin' ? 'n' : ''} ${selectedRole}` :
    'Choose your access level';

  return (
    <div className="flex items-center justify-center min-h-screen gradient-bg p-4 overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="w-full max-w-sm bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-10 border border-white/40 relative animate-in fade-in zoom-in-95 duration-500">
        {/* Decorative badge */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-primary text-[10px] font-bold uppercase tracking-[0.2em] px-5 py-2 rounded-full shadow-lg border border-primary/10 flex items-center gap-1.5 whitespace-nowrap">
          <Sparkles className="w-3 h-3" />
          {badgeLabel}
        </div>

        {/* Header */}
        <div className="flex flex-col items-center mb-10 mt-2">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-5 shadow-xl shadow-primary/20 transition-transform hover:scale-105">
            {step === 'password' && selectedUser ? (
              <img src={selectedUser.avatar} alt={selectedUser.name} className="w-10 h-10 rounded-full" />
            ) : roleIcon}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 font-display tracking-tight text-center">Internal Tasks</h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium text-center leading-snug">{subtitle}</p>
        </div>

        {/* ── Step: Role Selection ── */}
        {step === 'roles' && (
          <div className="space-y-3">
            <button
              onClick={() => handleRoleSelect('Admin')}
              className="w-full group flex items-center gap-4 p-4 bg-white/50 hover:bg-white border border-slate-100 rounded-[1.5rem] transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-0.5"
            >
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors">
                <ShieldCheck className="w-5 h-5 text-primary group-hover:text-white" />
              </div>
              <h3 className="font-bold text-slate-900 group-hover:text-primary">Admin</h3>
              <ArrowRight className="w-4 h-4 text-slate-300 ml-auto group-hover:translate-x-1 group-hover:text-primary transition-all" />
            </button>

            <button
              onClick={() => handleRoleSelect('Manager')}
              className="w-full group flex items-center gap-4 p-4 bg-white/50 hover:bg-white border border-slate-100 rounded-[1.5rem] transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-amber-500/10 hover:-translate-y-0.5"
            >
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center group-hover:bg-amber-500 transition-colors">
                <Briefcase className="w-5 h-5 text-amber-600 group-hover:text-white" />
              </div>
              <h3 className="font-bold text-slate-900 group-hover:text-amber-600">Manager</h3>
              <ArrowRight className="w-4 h-4 text-slate-300 ml-auto group-hover:translate-x-1 group-hover:text-amber-600 transition-all" />
            </button>

            <button
              onClick={() => handleRoleSelect('Employee')}
              className="w-full group flex items-center gap-4 p-4 bg-white/50 hover:bg-white border border-slate-100 rounded-[1.5rem] transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 hover:-translate-y-0.5"
            >
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                <Users className="w-5 h-5 text-emerald-600 group-hover:text-white" />
              </div>
              <h3 className="font-bold text-slate-900 group-hover:text-emerald-600">Employee</h3>
              <ArrowRight className="w-4 h-4 text-slate-300 ml-auto group-hover:translate-x-1 group-hover:text-emerald-600 transition-all" />
            </button>
          </div>
        )}

        {/* ── Step: Employee Direct Login (no profile list) ── */}
        {step === 'employee-login' && (
          <div className="animate-in slide-in-from-right-4 duration-300">
            {/* Info hint */}
            <div className="flex items-start gap-2.5 p-3 bg-emerald-50 border border-emerald-100 rounded-2xl mb-6">
              <Users className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-emerald-700 font-medium leading-snug">
                Use the email from your invitation and the password you set when you accepted it.
              </p>
            </div>

            <form onSubmit={handleEmployeeLogin} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 ml-1">Email Address</label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={employeeEmail}
                    onChange={(e) => setEmployeeEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full pl-10 pr-4 py-3 bg-white/50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-white transition-all text-sm font-medium"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 ml-1">Password</label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-12 py-3 bg-white/50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-white transition-all text-sm font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-slate-400 hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !employeeEmail || !password}
                className="w-full mt-2 group flex items-center justify-center gap-2 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-all duration-300 shadow-lg shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>Sign In <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>
                )}
              </button>
            </form>

            <button
              onClick={goBack}
              className="w-full mt-4 flex items-center justify-center gap-2 p-3 text-sm font-bold text-slate-400 hover:text-primary transition-colors hover:bg-primary/5 rounded-2xl group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              Back to roles
            </button>
          </div>
        )}

        {/* ── Step: Shared User List (Admins/Managers) ── */}
        {step === 'users' && (selectedRole === 'Admin' || selectedRole === 'Manager') && (
          <div className="space-y-3 animate-in slide-in-from-right-4 duration-300">
            {profilesLoading ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 gap-3">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-xs font-medium">Fetching {selectedRole}s...</p>
              </div>
            ) : availableProfiles.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm font-medium text-slate-400">No {selectedRole}s found.</p>
              </div>
            ) : (
              availableProfiles.map(u => (
                <button
                  key={u.id}
                  onClick={() => handleUserSelect(u)}
                  className="w-full group flex items-center gap-4 p-4 bg-white hover:bg-slate-50 border border-slate-100 rounded-[1.5rem] transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5"
                >
                  <div className={`w-12 h-12 rounded-full overflow-hidden border-2 border-slate-100 transition-all flex-shrink-0 ${selectedRole === 'Admin' ? 'group-hover:border-primary' : 'group-hover:border-amber-400'}`}>
                    <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <h3 className={`font-bold text-slate-900 leading-tight ${selectedRole === 'Admin' ? 'group-hover:text-primary' : 'group-hover:text-amber-600'}`}>{u.name}</h3>
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Secure {selectedRole} Access
                    </p>
                  </div>
                  <ArrowRight className={`w-4 h-4 text-slate-300 transition-colors flex-shrink-0 ${selectedRole === 'Admin' ? 'group-hover:text-primary' : 'group-hover:text-amber-500'}`} />
                </button>
              ))
            )}
            <button
              onClick={goBack}
              className="w-full mt-2 flex items-center justify-center gap-2 p-3 text-sm font-bold text-slate-400 hover:text-primary transition-colors hover:bg-primary/5 rounded-2xl group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              Back to roles
            </button>
          </div>
        )}

        {/* ── Step: Password Entry (Admin & Manager) ── */}
        {step === 'password' && selectedUser && (
          <div className="animate-in slide-in-from-right-4 duration-300">
            {/* Selected user card */}
            <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-2xl mb-6">
              <img
                src={selectedUser.avatar}
                alt={selectedUser.name}
                className="w-10 h-10 rounded-full border-2 border-white shadow-sm flex-shrink-0"
              />
              <div className="min-w-0">
                <p className="font-bold text-slate-900 text-sm leading-tight truncate">{selectedUser.name}</p>
                <p className="text-[10px] text-slate-400 font-medium truncate">{selectedUser.email}</p>
              </div>
              <Lock className="w-4 h-4 text-slate-300 ml-auto flex-shrink-0" />
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 ml-1">Password</label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-12 py-3 bg-white/50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-white transition-all text-sm font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-slate-400 hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !password}
                className="w-full group flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl transition-all duration-300 shadow-lg shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>Sign In <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>
                )}
              </button>
            </form>

            <button
              onClick={goBack}
              className="w-full mt-4 flex items-center justify-center gap-2 p-3 text-sm font-bold text-slate-400 hover:text-primary transition-colors hover:bg-primary/5 rounded-2xl group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              Back to {selectedRole}s
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
