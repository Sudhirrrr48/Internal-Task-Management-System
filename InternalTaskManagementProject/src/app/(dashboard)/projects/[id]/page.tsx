'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  LayoutGrid,
  List,
  Plus,
  MoreHorizontal,
  Flag,
  AlertTriangle,
  MessageSquare,
  Paperclip,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { KanbanBoard } from '@/components/KanbanBoard';
import { TaskDetailDrawer } from '@/components/TaskDetailDrawer';
import { CreateTaskModal } from '@/components/CreateTaskModal';
import Link from 'next/link';

type ViewType = 'board' | 'list';

function isOverdue(dueDateStr: string, status: string) {
  if (status === 'Done' || !dueDateStr) return false;
  return new Date(dueDateStr) < new Date();
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAdmin, isManager, isEmployee } = useUserRole();

  const allProjects = useAppStore((state) => state.projects);
  const allTasks = useAppStore((state) => state.tasks);
  const allUsers = useAppStore((state) => state.users);
  const allComments = useAppStore((state) => state.comments);
  const allAttachments = useAppStore((state) => state.attachments);

  const [view, setView] = useState<ViewType>('board');
  const [memberSearch, setMemberSearch] = useState('');
  const [isMembersExpanded, setIsMembersExpanded] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const project = allProjects.find(p => p.id === id);

  // Tasks for this project (role-scoped for employees)
  const projectTasks = allTasks.filter(t => {
    if (t.projectId !== id) return false;
    if (isEmployee) return t.assigneeId === user?.id;
    return true;
  });

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <FolderKanban className="w-16 h-16 text-slate-300" />
        <h2 className="text-2xl font-bold text-slate-700">Project Not Found</h2>
        <p className="text-slate-400 text-sm">This project doesn't exist or you don't have access.</p>
        <Link href="/projects" className="flex items-center gap-2 text-primary font-bold hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </Link>
      </div>
    );
  }

  // Stats
  const totalTasks = projectTasks.length;
  const doneTasks = projectTasks.filter(t => t.status === 'Done').length;
  const inProgressTasks = projectTasks.filter(t => t.status === 'In Progress').length;
  const overdueTasks = projectTasks.filter(t => isOverdue(t.dueDate, t.status)).length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  // Project members based on task assignments
  const projectMemberIds = Array.from(new Set(projectTasks.flatMap(t => t.assigneeIds || [t.assigneeId]).filter(Boolean)));
  const members = projectMemberIds
    .map(mid => {
      const u = allUsers.find(user => user.id === mid);
      if (!u) return null;
      return {
        ...u,
        assignedTasks: projectTasks.filter(t => (t.assigneeIds || []).includes(mid) || t.assigneeId === mid)
      };
    })
    .filter(Boolean) as (typeof allUsers[0] & { assignedTasks: typeof projectTasks })[];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Back + Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-3">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            All Projects
          </Link>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <FolderKanban className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 font-display">{project.name}</h1>
              {project.description && (
                <p className="text-slate-500 text-sm mt-1">{project.description}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* View toggle */}
          <div className="bg-white p-1 rounded-2xl border border-slate-100 card-shadow flex items-center gap-1">
            <button
              onClick={() => setView('board')}
              className={cn(
                'p-2 rounded-xl transition-all flex items-center gap-2 text-sm font-bold',
                view === 'board' ? 'bg-primary text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              Board
            </button>
            <button
              onClick={() => setView('list')}
              className={cn(
                'p-2 rounded-xl transition-all flex items-center gap-2 text-sm font-bold',
                view === 'list' ? 'bg-primary text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'
              )}
            >
              <List className="w-4 h-4" />
              List
            </button>
          </div>
          {(isAdmin || isManager) && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-primary text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tasks', value: totalTasks, icon: CheckCircle2, color: 'text-primary', bg: 'bg-primary/10' },
          { label: 'In Progress', value: inProgressTasks, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Completed', value: doneTasks, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Overdue', value: overdueTasks, icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
        ].map(s => (
          <div key={s.label} className="bg-white p-5 rounded-2xl border border-slate-100 card-shadow flex items-center gap-4">
            <div className={cn('p-3 rounded-2xl', s.bg)}>
              <s.icon className={cn('w-5 h-5', s.color)} />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{s.label}</p>
              <h3 className={cn('text-2xl font-bold font-display', s.color)}>{s.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Progress + Members row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Progress */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-100 card-shadow p-6 space-y-3">
          <div className="flex items-center justify-between text-sm font-bold">
            <span className="text-slate-700">Overall Progress</span>
            <span className="text-primary text-lg font-bold">{progress}%</span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 font-medium">{doneTasks} of {totalTasks} tasks completed</p>
        </div>

        {/* Assigned Members Card */}
        <div className="bg-white rounded-2xl border border-slate-100 card-shadow p-6 relative">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-slate-400" />
            <h3 className="font-bold text-slate-900 text-sm">Assigned Members</h3>
            <button 
              onClick={() => setIsMembersExpanded(!isMembersExpanded)}
              className="ml-auto p-1 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
            >
              {isMembersExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {/* Card Content (Always fixed height) */}
          <div className="space-y-4">
            {members.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No members assigned.</p>
            ) : (
              members.slice(0, 1).map(m => (
                <div key={m.id} className="flex items-center gap-3">
                  <div className="relative">
                    <img
                      src={m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.email}`}
                      alt={m.name}
                      className="w-10 h-10 rounded-full border border-slate-200"
                    />
                    <div className={cn(
                      'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white',
                      m.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300'
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                    <p className="text-[10px] text-slate-500 font-medium">{m.role}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Absolute Dropdown Overlay */}
          {isMembersExpanded && (
            <div className="absolute top-[calc(100%-8px)] left-0 right-0 z-[100] bg-white border border-slate-100 shadow-2xl rounded-2xl p-4 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={memberSearch}
                  autoFocus
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all"
                />
              </div>

              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {members.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase())).length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-4">No results found.</p>
                ) : (
                  members
                    .filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()))
                    .map(m => (
                      <div key={m.id} className="group/member space-y-2 pb-2 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 p-2 rounded-xl transition-colors">
                        <div className="flex items-center gap-3">
                          <img
                            src={m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.email}`}
                            alt={m.name}
                            className="w-8 h-8 rounded-full border border-slate-200"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{m.name}</p>
                            <p className="text-[9px] text-slate-500">{m.role}</p>
                          </div>
                          <span className="text-[9px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded-full border border-slate-100">
                            {m.assignedTasks.length} {m.assignedTasks.length === 1 ? 'Task' : 'Tasks'}
                          </span>
                        </div>
                        
                        <div className="pl-4 ml-4 border-l border-slate-100 space-y-1">
                          {m.assignedTasks.map(t => (
                            <div key={t.id} className="flex items-center gap-2 text-[10px] text-slate-400">
                              <div className={cn(
                                'w-1 h-1 rounded-full shrink-0',
                                t.status === 'Done' ? 'bg-emerald-400' :
                                t.status === 'In Progress' ? 'bg-amber-400' : 'bg-primary/40'
                              )} />
                              <span className="truncate">{t.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tasks section */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 font-display mb-6">Tasks</h2>

        {totalTasks === 0 ? (
          <div className="text-center py-20 text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No tasks in this project yet.</p>
            {(isAdmin || isManager) && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all"
              >
                <Plus className="w-4 h-4" /> Add First Task
              </button>
            )}
          </div>
        ) : (
          <>
            {view === 'board' && <KanbanBoard filteredTasks={projectTasks} />}

            {view === 'list' && (
              <div className="space-y-3">
                {projectTasks.map(task => {
                  const assignedUser = allUsers.find(u => u.id === task.assigneeId);
                  const commentCount = allComments.filter(c => c.taskId === task.id).length;
                  const attachmentCount = allAttachments.filter(a => a.taskId === task.id).length;
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <div
                      key={task.id}
                      onClick={() => { setSelectedTask(task); setDrawerOpen(true); }}
                      className="bg-white p-5 rounded-2xl border border-slate-100 card-shadow hover:border-primary/20 transition-all group cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={cn(
                          'w-2.5 h-2.5 rounded-full shrink-0',
                          task.status === 'Done' ? 'bg-emerald-500' :
                          task.status === 'In Progress' ? 'bg-amber-500' : 'bg-primary'
                        )} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-900 group-hover:text-primary transition-all truncate">{task.title}</h4>
                            {overdue && (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-500 rounded-full text-[10px] font-bold shrink-0">
                                <AlertTriangle className="w-2.5 h-2.5" /> Overdue
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-bold',
                              task.status === 'Done' ? 'bg-emerald-50 text-emerald-600' :
                              task.status === 'In Progress' ? 'bg-amber-50 text-amber-600' : 'bg-primary/10 text-primary'
                            )}>{task.status}</span>
                            <span className={cn('text-[10px] font-bold flex items-center gap-1',
                              task.priority === 'High' ? 'text-destructive' :
                              task.priority === 'Medium' ? 'text-amber-600' : 'text-emerald-600'
                            )}>
                              <Flag className="w-3 h-3" /> {task.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 shrink-0">
                        <div className="hidden md:flex items-center gap-3 text-slate-400">
                          <span className="flex items-center gap-1.5 text-[11px] font-bold">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className={commentCount > 0 ? 'text-primary' : ''}>{commentCount}</span>
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] font-bold">
                            <Paperclip className="w-3.5 h-3.5" />
                            <span className={attachmentCount > 0 ? 'text-primary' : ''}>{attachmentCount}</span>
                          </span>
                        </div>
                        <div className="hidden md:flex items-center gap-3">
                          <div className="flex -space-x-1.5 overflow-hidden">
                            {task.assigneeIds && task.assigneeIds.length > 0 ? (
                              task.assigneeIds.slice(0, 3).map((uid: string) => {
                                const u = allUsers.find(x => x.id === uid);
                                return (
                                  <img
                                    key={uid}
                                    src={u?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`}
                                    alt={u?.name || 'Assignee'}
                                    className="w-7 h-7 rounded-full border border-white relative"
                                    title={u?.name}
                                  />
                                );
                              })
                            ) : (
                              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=unassigned" alt="unassigned" className="w-6 h-6 rounded-full opacity-50 block" />
                            )}
                            {task.assigneeIds && task.assigneeIds.length > 3 && (
                              <div className="w-7 h-7 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 relative z-10">
                                +{task.assigneeIds.length - 3}
                              </div>
                            )}
                          </div>
                        </div>
                        <button className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-400">
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {isCreateModalOpen && (
        <CreateTaskModal
          onClose={() => setIsCreateModalOpen(false)}
          defaultProjectId={id}
        />
      )}

      <TaskDetailDrawer
        isOpen={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedTask(null); }}
        task={selectedTask}
      />
    </div>
  );
}
