'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  User,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function CompleteProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    const handleVerification = async () => {
      // 1. Get Params
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type') || 'invite';

      try {
        // 2. Exchange/Verify
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as any });
          if (error) throw error;
        }

        // 3. Establish User Context
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) throw new Error('Authenticity verification failed. Please request a new invite.');

        setUserEmail(user.email || '');
        
        // 4. Determine Role (from database or metadata)
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        
        setUserRole(profile?.role || 'Employee');
        setIsVerifying(false);
      } catch (err: any) {
        console.error('Invite verification error:', err);
        setVerifyError(err.message || 'The invite link is invalid or stale.');
        setIsVerifying(false);
      }
    };

    handleVerification();
  }, [searchParams]);

  const strength = (() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || password.length < 8 || password !== confirmPassword) return;

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Session expired.');

      // 1. Update Password in Supabase Auth
      const { error: pwdError } = await supabase.auth.updateUser({ password });
      if (pwdError) throw pwdError;

      // 2. Update Database Profile (Identity + Activation)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          full_name: fullName.trim(),
          status: 'active'
        })
        .eq('id', user.id);
      if (profileError) throw profileError;

      setIsDone(true);
      toast.success('Identity secured! Welcome to the workspace.');

      // 3. Cleanup: Sign out and redirect to role selection (login)
      await supabase.auth.signOut();
      
      setTimeout(() => {
        router.push(`/login?name=${encodeURIComponent(fullName.trim())}`);
      }, 2000);
    } catch (err: any) {
      toast.error(err.message || 'Updating profile failed.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <p className="text-slate-500 font-bold animate-pulse">Establishing secure connection...</p>
        </div>
      </div>
    );
  }

  if (verifyError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="w-full max-w-md bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl p-12 text-center animate-in zoom-in duration-500">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Invite Expired</h1>
          <p className="text-slate-500 text-sm mb-8 font-medium leading-relaxed">{verifyError}</p>
          <button 
            onClick={() => router.push('/login')} 
            className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-xl hover:bg-primary/90 transition-all font-display"
          >
            Back to Role Selection
          </button>
        </div>
      </div>
    );
  }

  if (isDone) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="w-full max-w-md bg-white border border-slate-100 rounded-[3rem] shadow-2xl p-12 text-center animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/10">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2 font-display">Success!</h2>
          <p className="text-slate-500 font-medium mb-8">Directing you to your role selection...</p>
          <div className="flex justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      {/* Subtle organic shapes for depth */}
      <div className="absolute top-[-5%] right-[-5%] w-[30%] h-[30%] bg-primary/5 rounded-full blur-[100px] -z-10" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] -z-10" />

      <div className="w-full max-w-md bg-white rounded-[3.5rem] shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-700">
        {/* Header Section (Clean White Theme) */}
        <div className="px-10 pt-14 pb-8 text-center bg-white border-b border-slate-50">
          <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner border border-slate-100">
            <User className="w-12 h-12 text-primary" />
          </div>
          <h1 className="text-4xl font-bold font-display tracking-tight text-slate-900">Complete Profile</h1>
          <p className="text-slate-400 text-sm mt-3 font-medium px-4">Initialize your identity across the workspace</p>
          
          <div className="mt-8 flex flex-wrap justify-center gap-3">
             <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-slate-50 rounded-2xl text-[11px] font-bold text-slate-500 border border-slate-100 shadow-sm">
                <Mail className="w-3.5 h-3.5 opacity-40 text-primary" />
                {userEmail}
             </div>
             <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-2xl text-[11px] font-bold border border-primary/10 tracking-wide">
                ROLE: {userRole}
             </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-7">
          {/* Identity Field */}
          <div className="space-y-2.5">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">Full Identity Name</label>
            <div className="relative group">
              <User className="absolute left-4.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-300 group-focus-within:text-primary transition-all" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. Julian Casablancas"
                required
                className="w-full pl-13 pr-5 py-4.5 bg-slate-50/50 border border-slate-200 rounded-[1.5rem] text-[15px] font-semibold text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all placeholder:text-slate-300"
              />
            </div>
          </div>

          {/* Password Logic */}
          <div className="space-y-2.5">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">Set Secure Password</label>
            <div className="relative group">
              <KeyRound className="absolute left-4.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-300 group-focus-within:text-primary transition-all" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
                className="w-full pl-13 pr-14 py-4.5 bg-slate-50/50 border border-slate-200 rounded-[1.5rem] text-[15px] font-semibold text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary transition-all"
              >
                {showPwd ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
            {/* Password Health */}
            {password.length > 0 && (
              <div className="flex gap-2 px-1.5 pt-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-all duration-700',
                      i <= strength 
                        ? (strength < 3 ? 'bg-amber-400' : 'bg-primary') 
                        : 'bg-slate-100'
                    )}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Double Check */}
          <div className="space-y-2.5">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">Confirm Account Access</label>
            <div className="relative group">
              <ShieldCheck className="absolute left-4.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-300 group-focus-within:text-primary transition-all" />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Verify password"
                required
                className="w-full pl-13 pr-14 py-4.5 bg-slate-50/50 border border-slate-200 rounded-[1.5rem] text-[15px] font-semibold text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary transition-all"
              >
                {showConfirm ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
            {confirmPassword && password !== confirmPassword && (
              <span className="text-[10px] text-destructive font-bold uppercase tracking-widest ml-2 animate-bounce">Verification mismatch</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !fullName.trim() || password.length < 8 || password !== confirmPassword}
            className="w-full bg-primary text-white py-5 rounded-[1.75rem] font-bold text-sm tracking-widest uppercase hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-3 group disabled:opacity-40 disabled:grayscale mt-4"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>Finish Setup <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" /></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={null}>
      <CompleteProfileContent />
    </Suspense>
  );
}
