'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  User,
  Calendar,
  Flag,
  CheckCircle2,
  Paperclip,
  MessageSquare,
  Send,
  MoreHorizontal,
  Download,
  Trash2,
  Loader2,
  Clock,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Archive,
  Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { supabase } from '@/lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';
import { toast } from 'sonner';

interface TaskDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  task: any;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(fileType: string) {
  if (fileType.startsWith('image/')) return <ImageIcon className="w-4 h-4 text-blue-500" />;
  if (fileType === 'application/pdf') return <FileText className="w-4 h-4 text-red-500" />;
  if (fileType.includes('zip') || fileType.includes('rar')) return <Archive className="w-4 h-4 text-amber-500" />;
  return <FileText className="w-4 h-4 text-slate-400" />;
}

function formatTimestamp(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function isOverdue(dueDateStr: string, status: string): boolean {
  if (status === 'Done' || !dueDateStr) return false;
  const due = new Date(dueDateStr);
  return due < new Date();
}

const statusConfig: Record<string, { label: string; dot: string; badge: string }> = {
  'Todo':        { label: 'To Do',       dot: 'bg-primary',    badge: 'bg-primary/10 text-primary' },
  'In Progress': { label: 'In Progress', dot: 'bg-amber-500',  badge: 'bg-amber-100 text-amber-700' },
  'Done':        { label: 'Done',        dot: 'bg-emerald-500',badge: 'bg-emerald-50 text-emerald-700' },
};

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({ isOpen, onClose, task }) => {
  const [comment, setComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'comments' | 'attachments'>('comments');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingTask, setIsDeletingTask] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const commentEndRef = useRef<HTMLDivElement>(null);

  const currentUser = useAppStore((state) => state.currentUser);
  const users = useAppStore((state) => state.users);
  const updateTaskStatus = useAppStore((state) => state.updateTaskStatus);
  const allComments = useAppStore((state) => state.comments);
  const allAttachments = useAppStore((state) => state.attachments);
  const addComment = useAppStore((state) => state.addComment);
  const removeComment = useAppStore((state) => state.removeComment);
  const addAttachment = useAppStore((state) => state.addAttachment);
  const removeAttachment = useAppStore((state) => state.removeAttachment);

  // Derived values (safe — computed after hooks, before early return)
  const comments = allComments.filter(c => c.taskId === task?.id);
  const attachments = allAttachments.filter(a => a.taskId === task?.id);

  // Auto-scroll to latest comment — must be BEFORE any early return
  useEffect(() => {
    if (!isOpen) return;
    commentEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments.length, isOpen]);

  // Early return AFTER all hooks
  if (!isOpen || !task) return null;

  const assignedUser = users.find(u => u.id === task.assigneeId);
  const overdue = isOverdue(task.dueDate, task.status);
  const statusCfg = statusConfig[task.status] || statusConfig['Todo'];

  const handleSendComment = async () => {
    if (!comment.trim() || !currentUser || isSubmittingComment) return;

    const trimmed = comment.trim();
    const tempId = `optimistic-${Date.now()}`;

    // 1. Optimistic update — show immediately
    addComment({
      id: tempId,
      taskId: task.id,
      userId: currentUser.id,
      content: trimmed,
      createdAt: new Date().toISOString(),
    });
    setComment('');
    setIsSubmittingComment(true);

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, userId: currentUser.id, content: trimmed }),
      });
      if (!res.ok) throw new Error('Failed to post comment');
      // The realtime channel will push the real row which addComment deduplicates
      // The temp optimistic entry will remain until the real one arrives, then
      // stay deduplicated. Remove optimistic entry once real one has arrived.
      // (The real INSERT event from Supabase will call addComment with the real id)
    } catch {
      // Roll back optimistic update on failure
      removeComment(tempId);
      setComment(trimmed);
      toast.error('Failed to send comment. Please try again.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.error('File too large — max 50 MB.');
      return;
    }

    const tempId = `optimistic-att-${Date.now()}`;

    // 1. Optimistic update — show file in list immediately
    addAttachment({
      id: tempId,
      taskId: task.id,
      uploadedBy: currentUser.id,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      storagePath: '',
      createdAt: new Date().toISOString(),
    });
    setActiveTab('attachments');
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('taskId', task.id);
      formData.append('userId', currentUser.id);

      const res = await fetch('/api/attachments', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      // Remove optimistic entry — the real row arrives via realtime INSERT
      removeAttachment(tempId);
      toast.success(`"${file.name}" uploaded!`);
    } catch {
      removeAttachment(tempId);
      toast.error('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleStatusChange = async (newStatus: 'Todo' | 'In Progress' | 'Done') => {
    if (task.status === newStatus) return;
    try {
      updateTaskStatus(task.id, newStatus);
      toast.success(`Task status updated to ${newStatus}`);

      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, status: newStatus, userId: currentUser.id }),
      });
      if (!res.ok) throw new Error('Update failed');
    } catch {
      updateTaskStatus(task.id, task.status);
      toast.error('Failed to update task status in database');
    }
  };

  const handleDeleteAttachment = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/attachments?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Attachment removed.');
    } catch {
      toast.error('Failed to delete attachment.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteTask = async () => {
    setIsDeletingTask(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/tasks/delete?id=${task.id}`, { 
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      });
      if (!res.ok) throw new Error('Failed to delete task');
      
      toast.success(`Task "${task.title}" deleted.`);
      setIsDeleteConfirmOpen(false);
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete task');
    } finally {
      setIsDeletingTask(false);
    }
  };

  const getDownloadUrl = (storagePath: string) => {
    const { data } = supabase.storage.from('task-attachments').getPublicUrl(storagePath);
    return data.publicUrl;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">

        {/* ── Header ── */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display">Task Details</h2>
          </div>
          <div className="flex items-center gap-2">
            {currentUser?.role === 'Admin' && (
              <button 
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-all"
                title="Delete Task"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button className="p-2 rounded-xl hover:bg-slate-50 text-slate-400">
              <MoreHorizontal className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-50 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto">

          {/* Title + Status + Priority */}
          <div className="px-8 pt-8 pb-6 space-y-4">
            <h1 className="text-2xl font-bold text-slate-900 font-display leading-tight">{task.title}</h1>

            <div className="flex flex-wrap gap-3 items-center">
              {/* Status dropdown */}
              <div className="relative group">
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value as any)}
                  className={cn(
                    'appearance-none pl-6 pr-8 py-1.5 rounded-full text-xs font-bold font-display cursor-pointer transition-all outline-none',
                    statusCfg.badge,
                    'hover:opacity-80'
                  )}
                >
                  <option value="Todo">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Done">Done</option>
                </select>
                <span className={cn('absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full pointer-events-none', statusCfg.dot)} />
                <MoreHorizontal className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 opacity-50 pointer-events-none" />
              </div>

              {/* Priority badge */}
              <span className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5',
                task.priority === 'High' ? 'bg-destructive/10 text-destructive' :
                task.priority === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'
              )}>
                <Flag className="w-3 h-3" />
                {task.priority} Priority
              </span>

              {/* Overdue badge */}
              {overdue && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 rounded-full text-xs font-bold animate-pulse">
                  <AlertTriangle className="w-3 h-3" />
                  Overdue
                </span>
              )}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="px-8 pb-6 grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3 h-3" /> Assignee{task.assigneeIds?.length > 1 ? 's' : ''}
              </label>
              <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-2xl border border-slate-100 flex-wrap min-h-[46px]">
                {task.assigneeIds && task.assigneeIds.length > 0 ? (
                  task.assigneeIds.map((uid: string) => {
                    const u = users.find(x => x.id === uid);
                    return (
                      <div key={uid} className="flex items-center gap-2 bg-white px-2 py-1 rounded-xl shadow-sm border border-slate-100" title={u?.name}>
                        <img 
                          src={u?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`} 
                          alt="avatar" 
                          className="w-5 h-5 rounded-full"
                        />
                        <span className="text-xs font-bold text-slate-700 max-w-[80px] truncate">{u?.name}</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex items-center gap-2 px-2 py-1">
                     <img
                       src={`https://api.dicebear.com/7.x/avataaars/svg?seed=unassigned`}
                       alt="Unassigned"
                       className="w-5 h-5 rounded-full border border-slate-200 opacity-50"
                     />
                     <span className="text-sm font-bold text-slate-400">Unassigned</span>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3 h-3" /> Due Date
              </label>
              <div className={cn(
                'flex items-center gap-2 p-3 rounded-2xl border',
                overdue ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'
              )}>
                <Clock className={cn('w-4 h-4', overdue ? 'text-red-500' : 'text-slate-400')} />
                <span className={cn('text-sm font-bold', overdue ? 'text-red-700' : 'text-slate-900')}>
                  {task.dueDate || 'No date'}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <div className="px-8 pb-6 space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
              <div className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-5 rounded-2xl border border-slate-100">
                {task.description}
              </div>
            </div>
          )}

          {/* ── Tabs: Comments / Attachments ── */}
          <div className="px-8 pb-2">
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl w-fit">
              <button
                onClick={() => setActiveTab('comments')}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all',
                  activeTab === 'comments'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Comments
                {comments.length > 0 && (
                  <span className="bg-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {comments.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('attachments')}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all',
                  activeTab === 'attachments'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                <Paperclip className="w-3.5 h-3.5" />
                Attachments
                {attachments.length > 0 && (
                  <span className="bg-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {attachments.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* ── Comments Tab ── */}
          {activeTab === 'comments' && (
            <div className="px-8 py-4 space-y-4">
              {comments.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">No comments yet.</p>
                  <p className="text-xs mt-1">Be the first to start the conversation!</p>
                </div>
              ) : (
                comments.map((c) => {
                  const author = users.find(u => u.id === c.userId);
                  const isMe = c.userId === currentUser?.id;
                  return (
                    <div key={c.id} className={cn('flex gap-3', isMe ? 'flex-row-reverse' : '')}>
                      <img
                        src={author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.userId}`}
                        alt={author?.name || 'User'}
                        className="w-8 h-8 rounded-xl flex-shrink-0 border border-slate-100"
                      />
                      <div className={cn('max-w-[75%] space-y-1', isMe ? 'items-end' : '')}>
                        <div className={cn('flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider', isMe ? 'justify-end' : '')}>
                          <span className={isMe ? 'text-primary' : 'text-slate-700'}>{isMe ? 'You' : (author?.name || 'Unknown')}</span>
                          <span>·</span>
                          <span>{formatTimestamp(c.createdAt)}</span>
                        </div>
                        <div className={cn(
                          'text-sm leading-relaxed p-4 rounded-2xl border',
                          isMe
                            ? 'bg-primary text-white border-primary/20 rounded-tr-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-100 rounded-tl-sm'
                        )}>
                          {c.content}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={commentEndRef} />
            </div>
          )}

          {/* ── Attachments Tab ── */}
          {activeTab === 'attachments' && (
            <div className="px-8 py-4 space-y-3">
              {/* Upload Area */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full flex items-center justify-center gap-3 py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all group disabled:opacity-50"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-bold">Uploading…</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold">Click to upload a file</span>
                    <span className="text-xs">(max 50 MB)</span>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileUpload}
              />

              {/* File List */}
              {attachments.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <Paperclip className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">No attachments yet.</p>
                  <p className="text-xs mt-1">Upload files to share with your team.</p>
                </div>
              ) : (
                attachments.map((att) => {
                  const uploader = users.find(u => u.id === att.uploadedBy);
                  const isDeleting = deletingId === att.id;
                  return (
                    <div
                      key={att.id}
                      className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 hover:border-primary/20 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center flex-shrink-0">
                          {getFileIcon(att.fileType)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate max-w-[200px]">{att.fileName}</p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {formatFileSize(att.fileSize)} · Uploaded by {uploader?.name || 'Unknown'} · {formatTimestamp(att.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <a
                          href={getDownloadUrl(att.storagePath)}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={att.fileName}
                          className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 hover:text-primary transition-colors"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        {(currentUser?.id === att.uploadedBy || currentUser?.role === 'Admin' || currentUser?.role === 'Manager') && (
                          <button
                            onClick={() => handleDeleteAttachment(att.id)}
                            disabled={isDeleting}
                            className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* ── Fixed Footer: Comment Input ── */}
        {activeTab === 'comments' && (
          <div className="px-6 py-4 border-t border-slate-100 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <img
                src={currentUser?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.id}`}
                alt="You"
                className="w-8 h-8 rounded-xl border border-slate-100 flex-shrink-0"
              />
              <div className="relative flex-1">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) handleSendComment(); }}
                  placeholder="Write a comment…"
                  className="w-full pl-5 pr-14 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all placeholder:text-slate-400"
                />
                <button
                  onClick={handleSendComment}
                  disabled={isSubmittingComment || !comment.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-xl shadow-md shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-40"
                >
                  {isSubmittingComment
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Send className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Fixed Footer: Upload button when on attachments tab ── */}
        {activeTab === 'attachments' && (
          <div className="px-6 py-4 border-t border-slate-100 bg-white shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary text-white rounded-2xl font-semibold text-sm shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {isUploading ? 'Uploading…' : 'Upload Attachment'}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleDeleteTask}
        isLoading={isDeletingTask}
        title="Delete Task?"
        description={`Are you sure you want to delete "${task.title}"? This action is permanent and will notify the assignee and creator.`}
        confirmText="Delete Task"
        variant="danger"
      />
    </div>
  );
};
