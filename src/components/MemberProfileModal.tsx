'use client';

import React, { useState } from 'react';
import { 
  X, 
  Mail, 
  Shield, 
  Calendar, 
  UserMinus, 
  Loader2,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserProfile } from '@/store/useAppStore';
import { useUserRole } from '@/context/RoleContext';
import { ConfirmDialog } from './ConfirmDialog';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface MemberProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: UserProfile | any;
  onRemoveSuccess?: () => void;
}

export const MemberProfileModal: React.FC<MemberProfileModalProps> = ({
  isOpen,
  onClose,
  member,
  onRemoveSuccess
}) => {
  const { isAdmin, user: currentUser } = useUserRole();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  if (!isOpen || !member) return null;

  const joinDate = member.createdAt 
    ? new Date(member.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: 'numeric' })
    : 'Unknown';

  const handleRemoveMember = async () => {
    setIsRemoving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch('/api/team/remove', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ userId: member.id }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to remove member');

      toast.success(`${member.name} has been removed from the workspace.`);
      setIsConfirmOpen(false);
      onClose();
      if (onRemoveSuccess) onRemoveSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Error removing member');
    } finally {
      setIsRemoving(false);
    }
  };

  const isOwnProfile = currentUser?.id === member.id;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-300">
          
          {/* Cover / Header Area */}
          <div className="h-32 bg-slate-900 relative overflow-hidden">
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent)]" />
             <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all backdrop-blur-sm z-10"
              >
                <X className="w-4 h-4" />
             </button>
          </div>

          <div className="px-8 pb-10 text-center">
            {/* Avatar Section */}
            <div className="relative -mt-16 mb-6 inline-block">
              <div className="w-32 h-32 rounded-[2.5rem] bg-white border-8 border-white shadow-2xl overflow-hidden">
                <img 
                  src={member.avatar} 
                  alt={member.name} 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Profile Info */}
            <div className="space-y-1 mb-8">
              <h2 className="text-3xl font-bold text-slate-900 font-display tracking-tight">{member.name}</h2>
              <div className={cn(
                "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                member.role === 'Admin' ? "bg-primary/10 text-primary" : 
                member.role === 'Manager' ? "bg-amber-100 text-amber-600" : "bg-emerald-50 text-emerald-600"
              )}>
                <Shield className="w-3 h-3" />
                {member.role}
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col items-center gap-2">
                 <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400 shadow-sm">
                    <Mail className="w-4 h-4" />
                 </div>
                 <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</p>
                    <p className="text-sm font-semibold text-slate-700">{member.email}</p>
                 </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col items-center gap-2">
                 <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400 shadow-sm">
                    <Calendar className="w-4 h-4" />
                 </div>
                 <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Joined Date</p>
                    <p className="text-sm font-semibold text-slate-700">{joinDate}</p>
                 </div>
              </div>
            </div>

            {/* Admin Controls */}
            {isAdmin && !isOwnProfile && (
              <div className="pt-8 border-t border-slate-50 space-y-4">
                 <button 
                  onClick={() => setIsConfirmOpen(true)}
                  className="w-full py-4 bg-red-50 text-red-500 font-bold rounded-2xl hover:bg-red-100 transition-all flex items-center justify-center gap-2 group"
                 >
                    <UserMinus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    Remove from Workspace
                 </button>
                 <p className="text-[10px] text-slate-400 font-medium">
                    <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5" />
                    Admin Action: Removing this user is permanent and will revoke all access.
                 </p>
              </div>
            )}
            
            {isOwnProfile && (
               <div className="pt-8 border-t border-slate-50">
                  <p className="text-sm text-slate-400 font-medium italic">
                    This is your account profile. Manage your security in Settings.
                  </p>
               </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleRemoveMember}
        isLoading={isRemoving}
        title="Remove Member?"
        description={`Are you sure you want to remove ${member.name} from the GarunaCDX workspace? This action will revoke their access and notify them of self-removal.`}
        confirmText="Remove Employee"
        variant="danger"
      />
    </>
  );
};
