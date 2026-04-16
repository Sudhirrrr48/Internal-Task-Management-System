'use client';

import React, { useState } from 'react';
import {
  Search, Bell, UserPlus, ChevronDown, Menu, Mail, Shield,
  User as UserIcon, X, Download, Loader2, CheckCircle2,
} from 'lucide-react';
import { useUserRole } from '@/context/RoleContext';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { UserRole } from '@/store/useAppStore';
import { toast } from 'sonner';
import { InviteModal } from '@/components/InviteModal';
import { supabase } from '@/lib/supabase';
import { NotificationPopover } from '@/components/NotificationPopover';

interface TopbarProps {
  onMenuClick: () => void;
}

// ─────────────────────────────────────────────
// Topbar
// ─────────────────────────────────────────────
export const Topbar = ({ onMenuClick }: TopbarProps) => {
  const { user, isAdmin, isManager } = useUserRole();
  const tasks = useAppStore((state) => state.tasks);
  const projects = useAppStore((state) => state.projects);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Notifications logic
  const notifications = useAppStore((state) => state.notifications);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleExport = () => {
    const headers = ['ID', 'Title', 'Project', 'Status', 'Priority', 'Due Date'];
    const rows = tasks.map((t) => {
      const project = projects.find((p) => p.id === t.projectId);
      return [t.id, t.title, project?.name || 'Unknown', t.status, t.priority, t.dueDate];
    });

    const csvContent = [headers, ...rows].map((e) => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `garunacdx_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported successfully');
  };

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-4 md:px-8 sticky top-0 z-[50]">
        <div className="flex items-center gap-4 flex-1 max-w-xl">
          <button
            onClick={onMenuClick}
            className="p-2 rounded-lg hover:bg-slate-50 text-slate-400 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden sm:flex items-center gap-2">
            <div className="h-8 px-4 bg-primary/10 text-primary font-bold text-sm rounded-full flex items-center shadow-inner">
              👋 Happy {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
            </div>
            <div className="h-8 px-4 bg-slate-50 text-slate-500 font-medium text-sm rounded-full flex items-center border border-slate-100">
              {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Removed static logos (+12) as requested */}

          <button
            onClick={handleExport}
            className="hidden md:flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-100 transition-all border border-slate-100"
          >
            <Download className="w-4 h-4" />
            Export
          </button>

          {(isAdmin || isManager) && (
            <button
              id="topbar-invite-btn"
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            >
              <UserPlus className="w-4 h-4" />
              Invite
            </button>
          )}

          <div className="relative">
            <button 
              onClick={(e) => { e.stopPropagation(); setIsNotificationsOpen(!isNotificationsOpen); }}
              className={cn(
                "relative p-2 rounded-xl transition-all",
                isNotificationsOpen ? "bg-primary/10 text-primary" : "hover:bg-slate-50 text-slate-400"
              )}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-destructive text-white text-[8px] font-bold rounded-full border-2 border-white flex items-center justify-center animate-in zoom-in duration-300">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {isNotificationsOpen && (
              <NotificationPopover onClose={() => setIsNotificationsOpen(false)} />
            )}
          </div>

          <div
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-3 pl-6 border-l border-slate-100 cursor-pointer group"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-900 font-display leading-tight">{user?.name || 'User'}</p>
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{user?.role || 'Member'}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 group-hover:border-primary transition-all">
              <img
                src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
                alt="Avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-all" />
          </div>
        </div>
      </header>

      {/* ── Invite Modal ── */}
      {isInviteOpen && user?.workspaceId && (
        <InviteModal
          workspaceId={user?.workspaceId}
          onClose={() => setIsInviteOpen(false)}
        />
      )}

      {/* Fallback: workspace not yet linked (mock mode) */}
      {isInviteOpen && !user?.workspaceId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsInviteOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center">
            <p className="text-slate-700 font-semibold">No workspace linked.</p>
            <p className="text-sm text-slate-400 mt-1">
              Please connect your Supabase account to use the invite feature.
            </p>
            <button
              onClick={() => setIsInviteOpen(false)}
              className="mt-6 px-6 py-2.5 bg-primary text-white rounded-xl font-bold text-sm"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* ── Profile Modal ── */}
      {isProfileOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsProfileOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="h-24 bg-primary relative">
              <button
                onClick={() => setIsProfileOpen(false)}
                className="absolute top-4 right-4 p-1.5 bg-white/20 hover:bg-white/30 rounded-full text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-8 pb-8">
              <div className="relative -mt-12 mb-4">
                <div className="w-24 h-24 rounded-3xl border-4 border-white bg-slate-100 overflow-hidden shadow-lg">
                  <img
                    src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 font-display">{user?.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                        isAdmin
                          ? 'bg-primary/10 text-primary'
                          : isManager
                            ? 'bg-amber-100 text-amber-600'
                            : 'bg-emerald-50 text-emerald-600'
                      )}
                    >
                      {user?.role}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-3 text-slate-600">
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Email</span>
                      <span className="text-sm font-medium">{user?.email}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600">
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Access Level</span>
                      <span className="text-sm font-medium">{user?.role} Permissions</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600">
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">User ID</span>
                      <span className="text-sm font-medium">{user?.id}</span>
                    </div>
                  </div>
                </div>

                  <button
                    onClick={async () => {
                      useAppStore.getState().setCurrentUser(null);
                      await supabase.auth.signOut();
                      setIsProfileOpen(false);
                      toast.success('Logged out successfully');
                      window.location.href = '/login'; 
                    }}
                    className="w-full mt-2 py-3 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-100 transition-all border border-red-100/50"
                  >
                    Sign Out
                  </button>

                  <button
                    onClick={() => setIsProfileOpen(false)}
                    className="w-full mt-4 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all"
                  >
                    Close Profile
                  </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
