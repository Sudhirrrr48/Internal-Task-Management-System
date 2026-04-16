'use client';

import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  MoreVertical,
  Search,
  X,
  ChevronDown,
} from 'lucide-react';
import { useUserRole } from '@/context/RoleContext';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { InviteModal } from '@/components/InviteModal';
import { MemberProfileModal } from '@/components/MemberProfileModal';

type RoleFilter = 'All' | 'Admin' | 'Manager' | 'Employee';

export default function TeamPage() {
  const { user, isAdmin, isManager } = useUserRole();
  const users = useAppStore((state) => state.users);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const filteredUsers = users.filter(m => {
    if (m.status !== 'active') return false;
    const q = searchQuery.toLowerCase();
    if (q && !m.name.toLowerCase().includes(q) && !m.email.toLowerCase().includes(q)) return false;
    if (roleFilter !== 'All' && m.role !== roleFilter) return false;
    return true;
  });

  const adminCount = users.filter(u => u.role === 'Admin').length;
  const managerCount = users.filter(u => u.role === 'Manager').length;
  const employeeCount = users.filter(u => u.role === 'Employee').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500" onClick={() => setShowRoleMenu(false)}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">Team Management</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your workspace members and their roles.</p>
        </div>
        {(isAdmin || isManager) && (
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="bg-primary text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            Invite Member
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Members', value: users.length, icon: Users, color: 'text-primary', bg: 'bg-primary/10', filter: 'All' as RoleFilter },
          { label: 'Admins', value: adminCount, icon: Shield, color: 'text-amber-600', bg: 'bg-amber-50', filter: 'Admin' as RoleFilter },
          { label: 'Managers', value: managerCount, icon: Shield, color: 'text-indigo-600', bg: 'bg-indigo-50', filter: 'Manager' as RoleFilter },
          { label: 'Employees', value: employeeCount, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50', filter: 'Employee' as RoleFilter },
        ].map((stat) => (
          <button
            key={stat.label}
            onClick={() => setRoleFilter(roleFilter === stat.filter ? 'All' : stat.filter)}
            className={cn(
              'bg-white p-4 rounded-2xl border text-left flex items-center gap-4 transition-all hover:border-primary/20',
              roleFilter === stat.filter ? 'border-primary/30 bg-primary/5' : 'border-slate-100'
            )}
          >
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
              <stat.icon className={cn('w-5 h-5', stat.color)} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
              <p className="text-xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 card-shadow flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search members by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-primary/20 transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border',
                roleFilter !== 'All'
                  ? 'bg-primary/10 border-primary/20 text-primary'
                  : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
              )}
            >
              Role: {roleFilter}
              <ChevronDown className="w-3 h-3" />
            </button>
            {showRoleMenu && (
              <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-30">
                {(['All', 'Admin', 'Manager', 'Employee'] as RoleFilter[]).map(r => (
                  <button
                    key={r}
                    onClick={() => { setRoleFilter(r); setShowRoleMenu(false); }}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold transition-all',
                      roleFilter === r ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50'
                    )}
                  >{r}</button>
                ))}
              </div>
            )}
          </div>
          {(searchQuery || roleFilter !== 'All') && (
            <button
              onClick={() => { setSearchQuery(''); setRoleFilter('All'); }}
              className="text-xs font-bold text-destructive hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Result count */}
      {(searchQuery || roleFilter !== 'All') && (
        <p className="text-sm text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-900">{filteredUsers.length}</span> of {users.length} members
        </p>
      )}

      {/* Members Grid */}
      {filteredUsers.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No members match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((member) => (
            <div key={member.id} className="group bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-xl hover:shadow-slate-200/50 transition-all relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />

              <div className="relative flex items-start justify-between mb-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white shadow-md">
                  <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                </div>
                <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-all">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <h3 className="text-lg font-bold text-slate-900 mb-1">{member.name}</h3>
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-4">
                  <Mail className="w-3 h-3" />
                  {member.email}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                  <div className={cn(
                    'px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    member.role === 'Admin' ? 'bg-primary/10 text-primary' :
                    member.role === 'Manager' ? 'bg-amber-50 text-amber-600' :
                    'bg-emerald-50 text-emerald-600'
                  )}>
                    {member.role}
                  </div>
                  <button 
                    onClick={() => { setSelectedMember(member); setIsProfileModalOpen(true); }}
                    className="text-xs font-bold text-slate-400 hover:text-primary transition-all"
                  >
                    View Profile
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isInviteModalOpen && user?.workspaceId && (
        <InviteModal
          workspaceId={user.workspaceId}
          onClose={() => setIsInviteModalOpen(false)}
        />
      )}

      {isProfileModalOpen && selectedMember && (
        <MemberProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => { setIsProfileModalOpen(false); setSelectedMember(null); }}
          member={selectedMember}
        />
      )}
    </div>
  );
}
