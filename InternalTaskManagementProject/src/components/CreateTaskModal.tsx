'use client';

import React, { useState } from 'react';
import { ListTodo, X, Loader2, CheckCircle2, Calendar, User, Flag, Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface CreateTaskModalProps {
  onClose: () => void;
  defaultProjectId?: string;
}

export function CreateTaskModal({ onClose, defaultProjectId }: CreateTaskModalProps) {
  const projects = useAppStore((state) => state.projects);
  const users = useAppStore((state) => state.users);
  const currentUser = useAppStore((state) => state.currentUser);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.id || '');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [showAssignees, setShowAssignees] = useState(false);
  const [dueDate, setDueDate] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !projectId) {
      toast.error('Task title and project are required.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: title.trim(), 
          description: description.trim(), 
          projectId, 
          priority, 
          assigneeIds, 
          dueDate,
          creatorId: currentUser?.id
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create task.');
      }

      setIsSuccess(true);
      toast.success(`Task "${title}" created!`);

      setTimeout(() => {
        onClose();
      }, 1500);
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
      <div className="relative w-full max-w-lg bg-white rounded-[2rem] shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="p-8 pb-4 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
              <ListTodo className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 font-display leading-tight">New Task</h2>
              <p className="text-xs text-slate-400 mt-0.5 font-medium uppercase tracking-wider">Assign tasks to your team</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all font-bold"
          >
            <X className="w-5 h-5 font-bold" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-8 pt-4 space-y-5">
          {isSuccess ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-slate-900 font-display">Task Created!</p>
                <p className="text-sm text-slate-500 mt-1">Populating it into the Kanban board...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Task Title */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Design System Update"
                  required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Detail (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What needs to be done?"
                  rows={2}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Project Selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 leading-none">Project</label>
                  <div className="relative">
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      required
                      className="w-full pl-5 pr-10 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary appearance-none transition-all"
                    >
                      <option value="" disabled>Select Project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <Flag className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Priority Selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 leading-none">Priority</label>
                  <div className="flex gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-100">
                    {(['Low', 'Medium', 'High'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={cn(
                          "flex-1 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all",
                          priority === p 
                            ? "bg-white text-slate-900 shadow-sm border border-slate-100" 
                            : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Due Date */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 leading-none">Due Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full pl-11 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Assignee Selection */}
                <div className="space-y-1.5 relative">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 leading-none">Assign To</label>
                  <div 
                    onClick={() => setShowAssignees(!showAssignees)}
                    className="w-full pl-11 pr-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none mt-3" />
                    <span className={cn("text-slate-600 truncate", assigneeIds.length === 0 && "text-slate-400")}>
                      {assigneeIds.length === 0 
                        ? "Unassigned" 
                        : assigneeIds.length === 1 
                          ? users.find(u => u.id === assigneeIds[0])?.name || "1 selected"
                          : `${assigneeIds.length} members selected`}
                    </span>
                  </div>
                  
                  {showAssignees && (
                    <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 flex flex-col">
                      <div className="pb-2 border-b border-slate-100 mb-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search members..."
                            value={assigneeSearch}
                            onChange={(e) => setAssigneeSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      <div className="overflow-y-auto max-h-48 pr-1 custom-scrollbar">
                        {users.filter(u => u.name.toLowerCase().includes(assigneeSearch.toLowerCase()) || (u.role && u.role.toLowerCase().includes(assigneeSearch.toLowerCase()))).length === 0 && (
                          <p className="text-xs text-slate-400 p-2 text-center font-medium">No users found.</p>
                        )}
                        {users.filter(u => u.name.toLowerCase().includes(assigneeSearch.toLowerCase()) || (u.role && u.role.toLowerCase().includes(assigneeSearch.toLowerCase()))).map((u) => {
                          const isSelected = assigneeIds.includes(u.id);
                          return (
                            <div
                              key={u.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setAssigneeIds(prev => 
                                  isSelected ? prev.filter(id => id !== u.id) : [...prev, u.id]
                                );
                              }}
                              className={cn(
                                "flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all mb-1",
                                isSelected ? "bg-primary/10" : "hover:bg-slate-50"
                              )}
                            >
                              <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`} className="w-8 h-8 rounded-full border border-slate-200" alt="avatar" />
                              <div className="flex-1 min-w-0">
                                <span className={cn("text-sm font-bold block truncate", isSelected ? "text-primary" : "text-slate-700")}>{u.name}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block truncate mt-0.5">{u.role}</span>
                              </div>
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 flex gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 bg-slate-50 text-slate-600 font-bold rounded-2xl hover:bg-slate-100 transition-all border border-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    'Create Task'
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
