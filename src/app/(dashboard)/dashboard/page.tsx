'use client';

import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  ListTodo, 
  AlertCircle,
  MoreHorizontal,
  Calendar,
  FolderKanban
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { toast } from 'sonner';
import { CreateProjectModal } from '@/components/CreateProjectModal';
import { CreateTaskModal } from '@/components/CreateTaskModal';

export default function DashboardPage() {
  const { user, isAdmin, isManager, isEmployee } = useUserRole();
  const allTasks = useAppStore((state) => state.tasks);
  const allProjects = useAppStore((state) => state.projects);

  // Role-scoped data: employees only see their own tasks / assigned projects
  const tasks = isEmployee
    ? allTasks.filter(t => t.assigneeId === user?.id)
    : allTasks;

  const projects = isEmployee
    ? allProjects.filter(p => {
        const userId = user?.id || '';
        return p.members.includes(userId) || allTasks.some(t => t.projectId === p.id && t.assigneeId === userId);
      })
    : allProjects;

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  // Calculate stats (role-scoped: employees see only their own data)
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
  const myTasksCount = isEmployee
    ? tasks.length // for employees, all visible tasks are already "their" tasks
    : tasks.filter(t => t.assigneeId === user?.id).length;

  const overdueTasks = tasks.filter(t => {
    if (t.status === 'Done' || !t.dueDate) return false;
    const dueDate = new Date(t.dueDate);
    return dueDate < new Date();
  }).slice(0, 3);

  const stats = [
    { name: isEmployee ? 'My Tasks' : 'Total Tasks', value: totalTasks.toString(), icon: ListTodo, color: 'text-primary', bg: 'bg-primary/10' },
    { name: 'Completed', value: completedTasks.toString(), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { name: 'In Progress', value: inProgressTasks.toString(), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { name: isEmployee ? 'My Projects' : 'My Tasks', value: isEmployee ? projects.length.toString() : myTasksCount.toString(), icon: isEmployee ? FolderKanban : Clock, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  const myAssignedTasks = tasks.filter(t => t.assigneeId === user?.id).slice(0, 4);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Manage tasks, track performance, and collaborate seamlessly.</p>
        </div>
      </div>

      {/* Greeting Card */}
      <div className="relative overflow-hidden bg-primary rounded-3xl p-8 text-white shadow-xl shadow-primary/20">
        <div className="relative z-10">
          <p className="text-primary-foreground/80 font-medium mb-1">{new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
          <h2 className="text-4xl font-bold font-display mb-6">Hi, {user?.name || 'User'}</h2>
          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md w-fit px-4 py-2 rounded-2xl border border-white/10">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-medium">{myTasksCount} Tasks Assigned to You</span>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-white/20 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white p-6 rounded-3xl border border-slate-100 card-shadow group hover:border-primary/20 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-3 rounded-2xl", stat.bg)}>
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
              <button className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-400">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-500 text-sm font-medium">{stat.name}</p>
            <h3 className="text-3xl font-bold text-slate-900 font-display mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* My Assigned Tasks */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900 font-display">My Assigned Tasks</h3>
            <button className="text-primary text-sm font-semibold hover:underline">View All</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myAssignedTasks.map((task) => (
              <div key={task.id} className="bg-white p-6 rounded-3xl border border-slate-100 card-shadow hover:border-primary/20 transition-all group">
                <div className="flex items-center justify-between mb-4">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    task.priority === 'High' ? "bg-destructive/10 text-destructive" : 
                    task.priority === 'Medium' ? "bg-amber-100 text-amber-600" : "bg-emerald-50 text-emerald-600"
                  )}>
                    {task.priority} Priority
                  </span>
                  <button className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-400">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
                <h4 className="font-bold text-slate-900 mb-1 group-hover:text-primary transition-all">{task.title}</h4>
                <p className="text-xs text-slate-400 mb-4 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" />
                  Due: {task.dueDate || 'No date'}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400">Status</span>
                    <span className="text-primary">{task.status}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all duration-1000",
                        task.status === 'Done' ? "bg-emerald-500 w-full" : 
                        task.status === 'In Progress' ? "bg-amber-500 w-1/2" : "bg-slate-300 w-0"
                      )}
                    />
                  </div>
                </div>
              </div>
            ))}
            {myAssignedTasks.length === 0 && (
              <div className="col-span-2 bg-slate-50 rounded-3xl p-12 text-center border-2 border-dashed border-slate-200">
                <p className="text-slate-400 font-medium">No tasks assigned to you yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity & Overdue */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900 font-display">System Overview</h3>
          </div>
          
          {/* Overdue Highlight */}
          <div className="bg-destructive/5 border border-destructive/10 rounded-3xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-destructive/10 rounded-xl">
                <AlertCircle className="w-5 h-5 text-destructive" />
              </div>
              <h4 className="font-bold text-destructive font-display">Overdue Tasks</h4>
            </div>
            <div className="space-y-3">
              {overdueTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-white/50 rounded-xl border border-destructive/5">
                  <span className="text-sm font-medium text-slate-700 truncate max-w-[140px]">{task.title}</span>
                  <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Overdue
                  </span>
                </div>
              ))}
              {overdueTasks.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-sm text-slate-400">All caught up!</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 card-shadow p-6">
            <h4 className="font-bold text-slate-900 mb-4">Quick Actions</h4>
            <div className="grid grid-cols-2 gap-3">
              {(isAdmin || isManager) && (
                <>
                  <button 
                    onClick={() => setIsTaskModalOpen(true)}
                    className="p-4 bg-slate-50 rounded-2xl hover:bg-primary/5 hover:text-primary transition-all text-center group"
                  >
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2 shadow-sm group-hover:bg-primary group-hover:text-white transition-all">
                      <ListTodo className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold">New Task</span>
                  </button>
                  <button 
                    onClick={() => setIsProjectModalOpen(true)}
                    className="p-4 bg-slate-50 rounded-2xl hover:bg-primary/5 hover:text-primary transition-all text-center group"
                  >
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2 shadow-sm group-hover:bg-primary group-hover:text-white transition-all">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold">New Project</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Real Modals ── */}
      {isTaskModalOpen && (
        <CreateTaskModal onClose={() => setIsTaskModalOpen(false)} />
      )}
      {isProjectModalOpen && user?.workspaceId && (
        <CreateProjectModal 
          workspaceId={user.workspaceId} 
          onClose={() => setIsProjectModalOpen(false)} 
        />
      )}
    </div>
  );
}
