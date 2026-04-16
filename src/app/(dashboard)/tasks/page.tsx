'use client';

import React, { useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Calendar,
  LayoutGrid,
  List,
  Table as TableIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { KanbanBoard } from '@/components/KanbanBoard';
import { CreateTaskModal } from '@/components/CreateTaskModal';
import { TaskDetailDrawer } from '@/components/TaskDetailDrawer';

type ViewType = 'board' | 'list' | 'table';
type SortBy = 'dueDate-asc' | 'dueDate-desc' | 'priority' | 'title';
type FilterStatus = 'All' | 'Todo' | 'In Progress' | 'Done';
type FilterPriority = 'All' | 'High' | 'Medium' | 'Low';

const PRIORITY_ORDER: Record<string, number> = { High: 0, Medium: 1, Low: 2 };

export default function TasksPage() {
  const { user, isAdmin, isManager, isEmployee } = useUserRole();
  const allTasks = useAppStore((state) => state.tasks);
  const projects = useAppStore((state) => state.projects);
  const users = useAppStore((state) => state.users);

  const [view, setView] = useState<ViewType>('board');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Search / Filter / Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('All');
  const [filterPriority, setFilterPriority] = useState<FilterPriority>('All');
  const [sortBy, setSortBy] = useState<SortBy>('dueDate-asc');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Task detail drawer state (for list/table views)
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Role-based base filtering
  const baseTasks = isEmployee ? allTasks.filter(t => t.assigneeId === user?.id) : allTasks;

  // Apply search + filters + sort
  const tasks = baseTasks
    .filter(t => {
      const q = searchQuery.toLowerCase();
      if (q && !t.title.toLowerCase().includes(q) && !t.description?.toLowerCase().includes(q)) return false;
      if (filterStatus !== 'All' && t.status !== filterStatus) return false;
      if (filterPriority !== 'All' && t.priority !== filterPriority) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'priority') return (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
      if (sortBy === 'dueDate-asc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'dueDate-desc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
      }
      return 0;
    });

  // Stats from base tasks (not filtered)
  const totalTasks = baseTasks.length;
  const completedTasks = baseTasks.filter(t => t.status === 'Done').length;
  const inProgressTasks = baseTasks.filter(t => t.status === 'In Progress').length;
  const overdueTasks = baseTasks.filter(t => {
    if (t.status === 'Done' || !t.dueDate) return false;
    return new Date(t.dueDate) < new Date();
  }).length;

  const activeFilterCount = (filterStatus !== 'All' ? 1 : 0) + (filterPriority !== 'All' ? 1 : 0);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-display">Tasks</h1>
          <p className="text-slate-500 text-sm mt-1">Manage and track all tasks across your workspace.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white p-1 rounded-2xl border border-slate-100 card-shadow flex items-center gap-1">
            {(['board', 'list', 'table'] as ViewType[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'p-2 rounded-xl transition-all flex items-center gap-2 text-sm font-bold capitalize',
                  view === v ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                {v === 'board' && <LayoutGrid className="w-4 h-4" />}
                {v === 'list' && <List className="w-4 h-4" />}
                {v === 'table' && <TableIcon className="w-4 h-4" />}
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
          {(isAdmin || isManager) && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-primary text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              New Task
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: totalTasks, icon: CheckSquare, color: 'text-primary', bg: 'bg-primary/10' },
          { label: 'In Progress', value: inProgressTasks, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Done', value: completedTasks, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Overdue', value: overdueTasks, icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
        ].map((s) => (
          <div key={s.label} className="bg-white p-5 rounded-3xl border border-slate-100 card-shadow flex items-center gap-4">
            <div className={cn('p-3 rounded-2xl', s.bg)}>
              <s.icon className={cn('w-5 h-5', s.color)} />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{s.label}</p>
              <h3 className={cn('text-2xl font-bold font-display', s.color)}>{s.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Search / Filter / Sort bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-100 card-shadow">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks..."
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

        <div className="flex items-center gap-3 relative">
          {/* Filter */}
          <div className="relative">
            <button
              onClick={() => { setShowFilterMenu(!showFilterMenu); setShowSortMenu(false); }}
              className={cn(
                'flex items-center gap-2 px-4 py-2 border rounded-xl text-sm font-bold transition-all',
                activeFilterCount > 0
                  ? 'bg-primary/10 border-primary/20 text-primary'
                  : 'bg-white border-slate-100 text-slate-500 hover:text-slate-900'
              )}
            >
              <Filter className="w-4 h-4" />
              Filter
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className="w-3 h-3" />
            </button>
            {showFilterMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-30 space-y-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Status</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['All', 'Todo', 'In Progress', 'Done'] as FilterStatus[]).map(s => (
                      <button
                        key={s}
                        onClick={() => setFilterStatus(s)}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-bold transition-all',
                          filterStatus === s ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        )}
                      >{s}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Priority</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['All', 'High', 'Medium', 'Low'] as FilterPriority[]).map(p => (
                      <button
                        key={p}
                        onClick={() => setFilterPriority(p)}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-bold transition-all',
                          filterPriority === p ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        )}
                      >{p}</button>
                    ))}
                  </div>
                </div>
                {activeFilterCount > 0 && (
                  <button
                    onClick={() => { setFilterStatus('All'); setFilterPriority('All'); }}
                    className="w-full text-xs font-bold text-destructive hover:underline text-center"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sort */}
          <div className="relative">
            <button
              onClick={() => { setShowSortMenu(!showSortMenu); setShowFilterMenu(false); }}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-900 transition-all"
            >
              <ArrowUpDown className="w-4 h-4" />
              Sort
              <ChevronDown className="w-3 h-3" />
            </button>
            {showSortMenu && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-30">
                {[
                  { value: 'dueDate-asc', label: 'Due Date (Earliest)' },
                  { value: 'dueDate-desc', label: 'Due Date (Latest)' },
                  { value: 'priority', label: 'Priority (High → Low)' },
                  { value: 'title', label: 'Title (A → Z)' },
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

          {/* Active filter pills */}
          {(filterStatus !== 'All' || filterPriority !== 'All' || searchQuery) && (
            <button
              onClick={() => { setSearchQuery(''); setFilterStatus('All'); setFilterPriority('All'); }}
              className="text-xs font-bold text-destructive hover:underline whitespace-nowrap"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="min-h-[600px]" onClick={() => { setShowFilterMenu(false); setShowSortMenu(false); }}>
        {view === 'board' && <KanbanBoard filteredTasks={tasks} />}

        {view === 'list' && (
          <div className="space-y-3">
            {tasks.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                <CheckSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No tasks match your filters.</p>
              </div>
            )}
            {tasks.map((task) => {
              const project = projects.find(p => p.id === task.projectId);
              const overdue = task.status !== 'Done' && task.dueDate && new Date(task.dueDate) < new Date();
              return (
                <div
                  key={task.id}
                  onClick={() => { setSelectedTask(task); setDrawerOpen(true); }}
                  className="bg-white p-5 rounded-2xl border border-slate-100 card-shadow hover:border-primary/20 transition-all group flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      'w-2.5 h-2.5 rounded-full shrink-0',
                      task.status === 'Done' ? 'bg-emerald-500' :
                      task.status === 'In Progress' ? 'bg-amber-500' : 'bg-primary'
                    )} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 group-hover:text-primary transition-all">{task.title}</h4>
                        {overdue && <span className="px-2 py-0.5 bg-red-50 text-red-500 text-[10px] font-bold rounded-full">Overdue</span>}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{project?.name || 'Unknown Project'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8 shrink-0">
                    <div className="text-right hidden md:block">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assignee{task.assigneeIds?.length > 1 ? 's' : ''}</p>
                      <div className="flex items-center justify-end -space-x-1.5 mt-1 overflow-hidden">
                        {task.assigneeIds && task.assigneeIds.length > 0 ? (
                          task.assigneeIds.slice(0, 3).map((uid: string) => {
                            const u = users.find(x => x.id === uid);
                            return (
                              <img
                                key={uid}
                                src={u?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`}
                                alt={u?.name || 'Assignee'}
                                className="w-6 h-6 rounded-full border border-white relative"
                                title={u?.name}
                              />
                            );
                          })
                        ) : (
                          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=unassigned" alt="unassigned" className="w-5 h-5 rounded-full opacity-50 block" />
                        )}
                        {task.assigneeIds && task.assigneeIds.length > 3 && (
                          <div className="w-6 h-6 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500 relative z-10">
                            +{task.assigneeIds.length - 3}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right hidden md:block">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Priority</p>
                      <p className={cn('text-xs font-bold mt-1', task.priority === 'High' ? 'text-destructive' : task.priority === 'Medium' ? 'text-amber-600' : 'text-emerald-600')}>{task.priority}</p>
                    </div>
                    <div className="text-right hidden lg:block">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Due Date</p>
                      <p className={cn('text-xs font-bold mt-1', overdue ? 'text-red-500' : 'text-slate-900')}>{task.dueDate || '—'}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === 'table' && (
          <div className="bg-white rounded-3xl border border-slate-100 card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Project</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assignee</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {tasks.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-16 text-center text-slate-400 text-sm font-medium">No tasks match your filters.</td></tr>
                  )}
                  {tasks.map((task) => {
                    const project = projects.find(p => p.id === task.projectId);
                    const overdue = task.status !== 'Done' && task.dueDate && new Date(task.dueDate) < new Date();
                    return (
                      <tr
                        key={task.id}
                        onClick={() => { setSelectedTask(task); setDrawerOpen(true); }}
                        className="hover:bg-slate-50/50 transition-all group cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 group-hover:text-primary transition-all">{task.title}</span>
                            {overdue && <span className="px-2 py-0.5 bg-red-50 text-red-500 text-[10px] font-bold rounded-full">Overdue</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4"><span className="text-xs font-medium text-slate-500">{project?.name || '—'}</span></td>
                        <td className="px-6 py-4">
                          <div className="flex -space-x-1.5">
                            {task.assigneeIds && task.assigneeIds.length > 0 ? (
                              task.assigneeIds.slice(0, 3).map((uid: string) => {
                                const u = users.find(x => x.id === uid);
                                return (
                                  <img
                                    key={uid}
                                    src={u?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`}
                                    alt={u?.name || 'Assignee'}
                                    className="w-6 h-6 rounded-full border border-white relative"
                                    title={u?.name}
                                  />
                                );
                              })
                            ) : (
                              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=unassigned" alt="unassigned" className="w-6 h-6 rounded-full opacity-50" />
                            )}
                            {task.assigneeIds && task.assigneeIds.length > 3 && (
                              <div className="w-6 h-6 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500 relative z-10">
                                +{task.assigneeIds.length - 3}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn('px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider',
                            task.status === 'Done' ? 'bg-emerald-50 text-emerald-600' :
                            task.status === 'In Progress' ? 'bg-amber-50 text-amber-600' : 'bg-primary/10 text-primary'
                          )}>{task.status}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn('text-xs font-bold',
                            task.priority === 'High' ? 'text-destructive' :
                            task.priority === 'Medium' ? 'text-amber-600' : 'text-emerald-600'
                          )}>{task.priority}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={cn('text-xs font-bold', overdue ? 'text-red-500' : 'text-slate-900')}>{task.dueDate || '—'}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {isCreateModalOpen && <CreateTaskModal onClose={() => setIsCreateModalOpen(false)} />}

      {/* Task detail drawer for List/Table views */}
      <TaskDetailDrawer
        isOpen={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedTask(null); }}
        task={selectedTask}
      />
    </div>
  );
}
