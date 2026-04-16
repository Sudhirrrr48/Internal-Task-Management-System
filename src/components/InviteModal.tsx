'use client';

import React, { useState } from 'react';
import { UserPlus, Mail, X, Loader2, CheckCircle2 } from 'lucide-react';
import { useUserRole } from '@/context/RoleContext';
import { UserRole } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface InviteModalProps {
  workspaceId: string;
  onClose: () => void;
}

export function InviteModal({ workspaceId, onClose }: InviteModalProps) {
  const { isAdmin } = useUserRole();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Employee');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Managers cannot invite other Admins
  const roleOptions: UserRole[] = isAdmin 
    ? ['Employee', 'Manager', 'Admin'] 
    : ['Employee', 'Manager'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), role, workspaceId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send invite.');
      }

      setIsSuccess(true);
      toast.success(`Invite sent to ${email}!`);

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-white/20">
        {/* Header */}
        <div className="p-6 pb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Invite Team Member</h2>
              <p className="text-xs text-slate-400 mt-0.5">Send an invite link to their email</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Divider */}
        <div className="h-px bg-slate-100 mx-6" />

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {isSuccess ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <p className="text-lg font-bold text-slate-900">Invite Sent!</p>
              <p className="text-sm text-slate-500 text-center px-4">
                An invite email has been sent to <span className="font-medium text-slate-700">{email}</span>.
              </p>
            </div>
          ) : (
            <>
              {/* Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-email"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all underline-none"
                  />
                </div>
              </div>

              {/* Role */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-role"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Assign Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {roleOptions.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={cn(
                        'py-2.5 rounded-xl text-sm font-semibold border transition-all',
                        role === r
                          ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-primary/40'
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending Invite…
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Send Invite
                  </>
                )}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
