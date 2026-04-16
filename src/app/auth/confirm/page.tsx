'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2, ShieldAlert } from 'lucide-react';

function AuthConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = React.useState('');
  const [isError, setIsError] = React.useState(false);

  useEffect(() => {
    const handleAuth = async () => {
      // 1. Verify link (token_hash or code)
      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type');
      const code = searchParams.get('code');

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as any });
        if (error) {
          console.error('Verify OTP error:', error);
          return handleError(error.message);
        }
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error('Exchange code error:', error);
          return handleError(error.message);
        }
      }

      // 2. Poll for session to ensure it's established before redirecting
      let sessionDetected = false;
      for (let i = 0; i < 5; i++) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          sessionDetected = true;
          break;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (sessionDetected) {
        // SUCCESS: Redirect to setup page
        router.push('/complete-profile');
        return;
      }

      // Timeout for error if polling fails
      setTimeout(async () => {
        const { data: { session: finalSession } } = await supabase.auth.getSession();
        if (!finalSession) {
          handleError('Invite link has expired or is invalid.');
        }
      }, 5000);
    };

    const handleError = (msg: string) => {
      setErrorMessage(msg);
      setIsError(true);
    };

    handleAuth();
  }, [searchParams, router]);

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 gradient-bg">
        <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-12 text-center animate-in zoom-in duration-500">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Invite Link Expired</h1>
          <p className="text-slate-500 text-sm mb-8">{errorMessage}</p>
          <button onClick={() => router.push('/login')} className="w-full py-3.5 bg-primary text-white font-bold rounded-2xl shadow-lg">Back to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-bg">
      <div className="flex flex-col items-center gap-6 animate-pulse">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
        <p className="text-white font-bold text-lg tracking-wide">Securely verifying your invitation...</p>
      </div>
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense fallback={null}>
      <AuthConfirmContent />
    </Suspense>
  );
}
