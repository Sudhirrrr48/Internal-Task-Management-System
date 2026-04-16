'use client';

import React, { useState } from 'react';
import {
  FolderKanban,
  Plus,
  Search,
  MoreHorizontal,
  Users,
  CheckCircle2,
  ArrowRight,
  X,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { CreateProjectModal } from '@/components/CreateProjectModal';
import Link from 'next/link';

type SortBy = 'name' | 'progress-desc' | 'tasks-desc';

export default function ProjectsPage() {
  const { user, isAdmin, isManager, isEmployee } = useUserRole();
  const allProjects = useAppStore((state) => state.projects);
  const tasks = useAppStore((state) => state.tasks);
  const users = useAppStore((state) => state.users);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Role-based filtering
  const baseProjects = (() => {
    if (!isEmployee) return allProjects;
    const userId = user?.id || '';
    return allProjects.filter(p => {
      const isMember = p.members.includes(userId);
      const hasAssignedTask = tasks.some(t => t.projectId === p.id && t.assigneeId === userId);
      return isMember || hasAssignedTask;
    });
  })();

  // Search + sort
  const projects = baseProjects
    .filter(p => {
      const q = searchQuery.toLowerCase();
      return !q || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      const getProgress = (p: typeof a) => {
        const pt = tasks.filter(t => t.projectId === p.id);
        if (!pt.length) return 0;
        return pt.filter(t => t.status === 'Done').length / pt.length;
      };
      const getTaskCount = (p: typeof a) => tasks.filter(t => t.projectId === p.id).length;
      if (sortBy === 'progress-desc') return getProgress(b) - getProgress(a);
      if (sortBy === 'tasks-desc') return getTaskCount(b) - getTaskCount(a);
      return 0;
    });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500" onClick={() => setShowSortMenu(false)}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">Projects</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your workspace projects and track their progress.</p>
        </div>
        {(isAdmin || isManager) && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-primary text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        )}
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-100 card-shadow">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects..."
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
        <div className="flex items-center gap-3">
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowSortMenu(!showSortMenu)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-900 transition-all"
            >
              <ArrowUpDown className="w-4 h-4" />
              Sort
              <ChevronDown className="w-3 h-3" />
            </button>
            {showSortMenu && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-30">
                {[
                  { value: 'name', label: 'Name (A → Z)' },
                  { value: 'progress-desc', label: 'Progress (High → Low)' },
                  { value: 'tasks-desc', label: 'Most Tasks' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { setSortBy(opt.value as SortBy); setShowSortMenu(false); }}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold transition-all',
                      sortBy === opt.value ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50'
                    )}
                  >{opt.label}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{searchQuery ? 'No projects match your search.' : 'No projects yet.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => {
            const projectTasks = tasks.filter(t => t.projectId === project.id);
            const completedTasks = projectTasks.filter(t => t.status === 'Done').length;
            const totalTasks = projectTasks.length;
            const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

            return (
              <div key={project.id} className="bg-white rounded-3xl border border-slate-100 card-shadow p-6 hover:border-primary/20 transition-all group flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10">
                    <FolderKanban className="w-6 h-6 text-primary" />
                  </div>
                  <button className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-400">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-primary transition-all">{project.name}</h3>
                <p className="text-sm text-slate-500 line-clamp-2 mb-6 leading-relaxed flex-1">
                  {project.description || 'No description provided.'}
                </p>

                <div className="flex items-center justify-between gap-4 mb-5">
                  {/* Member avatars */}
                  {project.members.length > 0 && (
                    <div className="flex -space-x-2 overflow-hidden items-center">
                    {project.members.slice(0, 4).map(memberId => {
                      const mUser = users.find(u => u.id === memberId);
                      return (
                        <img
                          key={memberId}
                          className="inline-block h-8 w-8 rounded-full ring-2 ring-white"
                          src={mUser?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${memberId}`}
                          alt={mUser?.name || 'Member'}
                          title={mUser?.name}
                        />
                      );
                    })}
                    {project.members.length > 4 && (
                      <div className="inline-flex h-8 w-8 rounded-full ring-2 ring-white bg-slate-100 items-center justify-center text-[10px] font-bold text-slate-500">
                        +{project.members.length - 4}
                      </div>
                    )}

                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-bold text-slate-700">{completedTasks}/{totalTasks} Done</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-2 mb-5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span className="text-slate-400">Progress</span>
                    <span className="text-primary">{progress}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-700"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-50 text-slate-600 font-bold rounded-xl hover:bg-primary hover:text-white transition-all group/btn"
                >
                  View Project
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-all" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {isCreateModalOpen && user?.workspaceId && (
        <CreateProjectModal
          workspaceId={user.workspaceId}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}
