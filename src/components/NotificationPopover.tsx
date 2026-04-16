'use client';

import React, { useEffect, useRef } from 'react';
import { Bell, CheckCircle2, MessageSquare, Clock, X, ExternalLink } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import Link from 'next/link';

interface NotificationPopoverProps {
  onClose: () => void;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({ onClose }) => {
  const notifications = useAppStore((state) => state.notifications);
  const markNotificationAsRead = useAppStore((state) => state.markNotificationAsRead);
  const currentUser = useAppStore((state) => state.currentUser);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Filter to show only UNREAD notifications as requested ("they should disappear")
  const unreadNotifications = notifications.filter(n => !n.isRead);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id }),
      });
      if (res.ok) {
        markNotificationAsRead(id);
      }
    } catch (err) {
      console.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser?.id) return;
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true, userId: currentUser.id }),
      });
      if (res.ok) {
        unreadNotifications.forEach(n => markNotificationAsRead(n.id));
        toast.success('All notifications marked as read');
      }
    } catch (err) {
      console.error('Failed to mark all as read');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'assignment': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'update': return <Clock className="w-4 h-4 text-amber-500" />;
      case 'comment': return <MessageSquare className="w-4 h-4 text-primary" />;
      default: return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div 
      ref={popoverRef}
      className="absolute top-14 right-0 w-80 md:w-96 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-[100] animate-in zoom-in-95 duration-200"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900 font-display">Notifications</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Stay updated with your tasks</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadNotifications.length > 0 && (
            <button 
              onClick={handleMarkAllRead}
              className="text-[10px] font-bold text-primary hover:text-primary/80 uppercase tracking-widest bg-primary/5 px-2 py-1 rounded-lg transition-colors"
            >
              Mark all read
            </button>
          )}
          <button 
            onClick={(e) => { e.stopPropagation(); onClose(); }} 
            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
        {unreadNotifications.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bell className="w-8 h-8 text-slate-200" />
            </div>
            <p className="text-sm font-bold text-slate-900">All caught up!</p>
            <p className="text-xs text-slate-400 mt-1">No unread notifications for now.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {unreadNotifications.map((n) => (
              <div 
                key={n.id} 
                className="p-4 hover:bg-slate-50 transition-all cursor-pointer relative group bg-primary/5"
              >
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-white border border-primary/10 flex items-center justify-center flex-shrink-0 shadow-sm transition-all group-hover:scale-110">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-xs font-bold leading-tight text-slate-900">
                        {n.title}
                      </p>
                      <span className="text-[10px] text-slate-400 font-medium flex-shrink-0">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-2">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-3">
                      {n.taskId && (
                        <Link 
                          href="/tasks"
                          onClick={(e) => { 
                            e.stopPropagation();
                            handleMarkAsRead(n.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold text-primary hover:underline uppercase tracking-wider"
                        >
                          View Task
                          <ExternalLink className="w-2.5 h-2.5" />
                        </Link>
                      )}
                      <button 
                        onClick={(e) => handleMarkAsRead(n.id, e)}
                        className="text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
                <span className="absolute top-4 right-4 w-2 h-2 bg-primary rounded-full ring-4 ring-primary/10 shadow-sm" />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
        <button 
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors w-full py-2.5 bg-white rounded-xl border border-slate-100 hover:bg-slate-50 shadow-sm"
        >
          Close Panel
        </button>
      </div>
    </div>
  );
};
