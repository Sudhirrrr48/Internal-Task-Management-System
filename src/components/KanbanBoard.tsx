'use client';

import React, { useState } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult
} from '@hello-pangea/dnd';
import {
  MoreHorizontal,
  Paperclip,
  MessageSquare,
  Plus,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { toast } from 'sonner';
import { TaskDetailDrawer } from './TaskDetailDrawer';

const columns = [
  { id: 'Todo',        title: 'To Do',       color: 'bg-primary',     ring: 'ring-primary/20' },
  { id: 'In Progress', title: 'In Progress',  color: 'bg-amber-500',   ring: 'ring-amber-200' },
  { id: 'Done',        title: 'Done',         color: 'bg-emerald-500', ring: 'ring-emerald-200' },
];

function isOverdue(dueDateStr: string, status: string) {
  if (status === 'Done' || !dueDateStr) return false;
  return new Date(dueDateStr) < new Date();
}

export const KanbanBoard = ({ filteredTasks }: { filteredTasks?: any[] }) => {
  const { user, isAdmin, isManager, isEmployee } = useUserRole();
  const allTasks = useAppStore((state) => state.tasks);
  const users = useAppStore((state) => state.users);
  const allComments = useAppStore((state) => state.comments);
  const allAttachments = useAppStore((state) => state.attachments);
  const updateTaskStatus = useAppStore((state) => state.updateTaskStatus);

  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Use filteredTasks from parent (search/filter) or fall back to role-based store
  const defaultTasks = isEmployee ? allTasks.filter(t => t.assigneeIds?.includes(user?.id || '')) : allTasks;
  const tasks = filteredTasks ?? defaultTasks;

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const task = tasks.find(t => t.id === draggableId);
    if (!task) return;

    const canDrag = isAdmin || isManager || task.assigneeIds?.includes(user?.id || '');
    if (!canDrag) { toast.error('You can only move your own tasks'); return; }

    const oldStatus = task.status;
    const newStatus = destination.droppableId as any;

    updateTaskStatus(draggableId, newStatus);
    toast.success(`Task moved to ${newStatus}`);

    // Persist to backend
    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: draggableId, status: newStatus, userId: user?.id }),
      });
      if (!res.ok) throw new Error('Failed to save status');
    } catch (err) {
      // Revert on failure
      updateTaskStatus(draggableId, oldStatus);
      toast.error('Failed to update task status in database');
    }
  };

  const openTask = (task: any) => {
    setSelectedTask(task);
    setDrawerOpen(true);
  };

  return (
    <>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 h-full">
          {columns.map((column) => (
            <div key={column.id} className="flex flex-col h-full min-w-[300px]">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-3">
                  <div className={cn('w-2 h-2 rounded-full', column.color)} />
                  <h3 className="font-bold text-slate-900 font-display">{column.title}</h3>
                  <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {tasks.filter(t => t.status === column.id).length}
                  </span>
                </div>
                {(isAdmin || isManager) && (
                  <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>

              <Droppable droppableId={column.id}>
                {(provided, snapshot) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className={cn(
                      'flex-1 space-y-4 p-2 rounded-2xl transition-all min-h-[500px]',
                      snapshot.isDraggingOver ? 'bg-slate-100/50' : 'bg-transparent'
                    )}
                  >
                    {tasks
                      .filter(t => t.status === column.id)
                      .map((task, index) => {
                        const assignedUser = users.find(u => u.id === task.assigneeId);
                        const commentCount = allComments.filter(c => c.taskId === task.id).length;
                        const attachmentCount = allAttachments.filter(a => a.taskId === task.id).length;
                        const overdue = isOverdue(task.dueDate, task.status);

                        return (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                onClick={() => openTask(task)}
                                className={cn(
                                  'bg-white p-5 rounded-3xl border border-slate-100 card-shadow group hover:border-primary/20 transition-all cursor-pointer',
                                  snapshot.isDragging ? `shadow-2xl ring-2 ${column.ring}` : ''
                                )}
                              >
                                {/* Priority + Actions */}
                                <div className="flex items-center justify-between mb-3">
                                  <span className={cn(
                                    'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                                    task.priority === 'High' ? 'bg-destructive/10 text-destructive' :
                                    task.priority === 'Medium' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                                  )}>
                                    {task.priority}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {overdue && (
                                      <span className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-500 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                        <AlertTriangle className="w-2.5 h-2.5" />
                                        Overdue
                                      </span>
                                    )}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); }}
                                      className="p-1 rounded-md hover:bg-slate-50 text-slate-400 opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                      <MoreHorizontal className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {/* Title + Description */}
                                <h4 className="font-bold text-slate-900 mb-1.5 group-hover:text-primary transition-all">{task.title}</h4>
                                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">{task.description}</p>

                                {/* Footer */}
                                <div className="flex flex-col gap-3 pt-3 border-t border-slate-50">
                                  <div className="flex items-center justify-between">
                                    {/* Comment + Attachment counts */}
                                    <div className="flex items-center gap-3 text-slate-400">
                                      <button
                                        onClick={(e) => { e.stopPropagation(); openTask(task); }}
                                        className="flex items-center gap-1.5 hover:text-primary transition-colors group/btn"
                                        title="Comments"
                                      >
                                        <MessageSquare className="w-3.5 h-3.5 group-hover/btn:text-primary" />
                                        <span className={cn(
                                          'text-[10px] font-bold',
                                          commentCount > 0 ? 'text-primary' : ''
                                        )}>
                                          {commentCount}
                                        </span>
                                      </button>
                                      <button
                                        onClick={(e) => { e.stopPropagation(); openTask(task); }}
                                        className="flex items-center gap-1.5 hover:text-primary transition-colors group/btn"
                                        title="Attachments"
                                      >
                                        <Paperclip className="w-3.5 h-3.5 group-hover/btn:text-primary" />
                                        <span className={cn(
                                          'text-[10px] font-bold',
                                          attachmentCount > 0 ? 'text-primary' : ''
                                        )}>
                                          {attachmentCount}
                                        </span>
                                      </button>
                                    </div>

                                    {/* Due Date */}
                                    <div className="flex items-center gap-1">
                                      <Clock className={cn('w-3 h-3', overdue ? 'text-red-400' : 'text-slate-400')} />
                                      <span className={cn(
                                        'text-[10px] font-bold',
                                        overdue ? 'text-red-500' : 'text-slate-500'
                                      )}>
                                        {task.dueDate || 'No date'}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Assignees */}
                                  <div className="flex items-center gap-2 bg-slate-50/70 p-2 rounded-xl">
                                    <div className="flex -space-x-1.5 overflow-hidden">
                                      {task.assigneeIds && task.assigneeIds.length > 0 ? (
                                        task.assigneeIds.slice(0, 3).map((uid: string) => {
                                          const aUser = users.find(u => u.id === uid);
                                          return (
                                            <img
                                              key={uid}
                                              src={aUser?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`}
                                              alt={aUser?.name || 'Assignee'}
                                              className="w-6 h-6 rounded-full border border-white relative"
                                              title={aUser?.name}
                                            />
                                          );
                                        })
                                      ) : (
                                        <img
                                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=unassigned`}
                                          alt="Unassigned"
                                          className="w-6 h-6 rounded-full border border-white"
                                        />
                                      )}
                                      {task.assigneeIds && task.assigneeIds.length > 3 && (
                                        <div className="w-6 h-6 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500 relative z-10">
                                          +{task.assigneeIds.length - 3}
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0 pl-1">
                                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Assignee{task.assigneeIds?.length > 1 ? 's' : ''}</p>
                                      <p className="text-xs font-bold text-slate-700 truncate">
                                        {task.assigneeIds?.length === 0 ? 'Unassigned' : 
                                         task.assigneeIds?.length === 1 ? users.find(u => u.id === task.assigneeIds[0])?.name :
                                         `${task.assigneeIds?.length} members`
                                        }
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        isOpen={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedTask(null); }}
        task={selectedTask}
      />
    </>
  );
};
