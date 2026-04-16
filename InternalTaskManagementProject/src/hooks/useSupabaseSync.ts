'use client';

import { useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAppStore, UserProfile, Project, Task, Comment, Attachment } from '@/store/useAppStore';

export function useSupabaseSync() {
  const currentUser = useAppStore((state) => state.currentUser);
  const setUsers = useAppStore((state) => state.setUsers);
  const setProjects = useAppStore((state) => state.setProjects);
  const setTasks = useAppStore((state) => state.setTasks);
  const setComments = useAppStore((state) => state.setComments);
  const setAttachments = useAppStore((state) => state.setAttachments);
  const setNotifications = useAppStore((state) => state.setNotifications);
  const addNotification = useAppStore((state) => state.addNotification);
  const updateUser = useAppStore((state) => state.updateUser);
  const addComment = useAppStore((state) => state.addComment);
  const removeComment = useAppStore((state) => state.removeComment);
  const addAttachment = useAppStore((state) => state.addAttachment);
  const removeAttachment = useAppStore((state) => state.removeAttachment);

  // Sync state tracking
  const isSyncingRef = useRef(false);
  const lastSyncTimeRef = useRef(0);

  const syncData = useCallback(async (isInitial = false, force = false) => {
    if (!currentUser?.workspaceId) return;
    
    // Throttling: Prevent multiple syncs within 2 seconds unless forced
    const now = Date.now();
    if (!isInitial && !force && isSyncingRef.current) return;
    if (!isInitial && !force && now - lastSyncTimeRef.current < 2000) return;

    const workspaceId = currentUser.workspaceId;
    isSyncingRef.current = true;
    lastSyncTimeRef.current = now;

    console.log('🔄 [Supabase Sync] Starting optimized parallel sync for workspace:', workspaceId);

    try {
      // ROUND 1: Base Entities (Profiles, Projects, Notifications)
      const [profilesRes, projectsRes, notificationsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('workspace_id', workspaceId),
        supabase.from('projects').select('*').eq('workspace_id', workspaceId),
        supabase.from('notifications').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(50)
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (projectsRes.error) throw projectsRes.error;

      // Process Profiles
      if (profilesRes.data) {
        const usersList = profilesRes.data.map((p: any) => ({
          id: p.id,
          name: p.full_name || 'Unknown User',
          email: p.email,
          role: p.role || 'Employee',
          avatar: p.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.email}`,
          workspaceId: p.workspace_id,
          createdAt: p.created_at,
          status: p.status || 'active',
        }));
        setUsers(usersList);

        // Targeted update for currentUser to ensure Header/Sidebar avatars stay in sync
        const myProfile = usersList.find(u => u.id === currentUser.id);
        if (myProfile) {
          updateUser(currentUser.id, myProfile);
        }
      }

      // Process Notifications
      if (notificationsRes.data) {
        setNotifications(notificationsRes.data.map((n: any) => ({
          id: n.id,
          userId: n.user_id,
          type: n.type,
          taskId: n.task_id,
          title: n.title,
          message: n.message,
          link: n.link,
          isRead: n.is_read,
          createdAt: n.created_at,
        })));
      }

      const projectsData = projectsRes.data || [];
      const projectIds = projectsData.map(p => p.id);

      // ROUND 2: Project-related Data (Members, Tasks)
      if (projectIds.length > 0) {
        const [membersRes, tasksRes] = await Promise.all([
          supabase.from('project_members').select('*').in('project_id', projectIds),
          supabase.from('tasks').select('*').in('project_id', projectIds)
        ]);

        const mappedProjects: Project[] = projectsData.map((p: any) => ({
          id: p.id,
          name: p.name,
          description: p.description || '',
          members: (membersRes.data || []).filter(m => m.project_id === p.id).map(m => m.user_id),
          status: 'Active',
          color: 'bg-primary'
        }));
        setProjects(mappedProjects);

        const tasksData = tasksRes.data || [];
        const taskIds = tasksData.map(t => t.id);

        // ROUND 3: Task-related Data (Assignees, Comments, Attachments)
        if (taskIds.length > 0) {
          const [assigneesRes, commentsRes, attachmentsRes] = await Promise.all([
            supabase.from('task_assignees').select('task_id, user_id').in('task_id', taskIds),
            supabase.from('comments').select('*').in('task_id', taskIds).order('created_at', { ascending: true }),
            supabase.from('attachments').select('*').in('task_id', taskIds).order('created_at', { ascending: true })
          ]);

          setTasks(tasksData.map((t: any) => {
            const taskAssignees = (assigneesRes.data || []).filter(a => a.task_id === t.id).map(a => a.user_id);
            return {
              id: t.id,
              title: t.title,
              description: t.description || '',
              projectId: t.project_id,
              status: (t.status as any) || 'Todo',
              priority: (t.priority as any) || 'Medium',
              assigneeId: t.assigned_to || (taskAssignees[0] ?? ''),
              assigneeIds: taskAssignees.length > 0 ? taskAssignees : (t.assigned_to ? [t.assigned_to] : []),
              dueDate: t.due_date ? new Date(t.due_date).toLocaleDateString() : '',
              createdAt: t.created_at,
            };
          }));

          setComments((commentsRes.data || []).map((c: any) => ({
            id: c.id,
            taskId: c.task_id,
            userId: c.user_id,
            content: c.content,
            createdAt: c.created_at,
          })));

          setAttachments((attachmentsRes.data || []).map((a: any) => ({
            id: a.id,
            taskId: a.task_id,
            uploadedBy: a.uploaded_by,
            fileName: a.file_name,
            fileSize: a.file_size,
            fileType: a.file_type,
            storagePath: a.storage_path,
            createdAt: a.created_at,
          })));
        }
      } else {
        setProjects([]);
        setTasks([]);
        setComments([]);
        setAttachments([]);
      }
    } catch (error: any) {
      console.error('💥 [Supabase Sync] Sync failed:', error.message || error);
    } finally {
      isSyncingRef.current = false;
    }
  }, [currentUser?.id, currentUser?.workspaceId, setUsers, setProjects, setTasks, setComments, setAttachments, setNotifications]);

  useEffect(() => {
    // Initial sync
    syncData(true);

    // Setup Realtime Channels
    const structureChannel = supabase
      .channel('structure-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => syncData(false, true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => syncData(false, true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => syncData(false, true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_members' }, () => syncData(false, true))
      .subscribe();

    const commentsChannel = supabase
      .channel('realtime-comments')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments' }, (payload) => {
        const c = payload.new as any;
        addComment({ id: c.id, taskId: c.task_id, userId: c.user_id, content: c.content, createdAt: c.created_at });
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'comments' }, (payload) => {
        removeComment((payload.old as any).id);
      })
      .subscribe();

    const attachmentsChannel = supabase
      .channel('realtime-attachments')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'attachments' }, (payload) => {
        const a = payload.new as any;
        addAttachment({
          id: a.id, taskId: a.task_id, uploadedBy: a.uploaded_by, fileName: a.file_name, 
          fileSize: a.file_size, fileType: a.file_type, storagePath: a.storage_path, createdAt: a.created_at 
        });
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'attachments' }, (payload) => {
        removeAttachment((payload.old as any).id);
      })
      .subscribe();

    const notificationsChannel = supabase
      .channel('realtime-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const n = payload.new as any;
        if (n.user_id === currentUser?.id) {
          addNotification({
            id: n.id, userId: n.user_id, type: n.type, taskId: n.task_id, title: n.title, 
            message: n.message, link: n.link, isRead: n.is_read, createdAt: n.created_at 
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(structureChannel);
      supabase.removeChannel(commentsChannel);
      supabase.removeChannel(attachmentsChannel);
      supabase.removeChannel(notificationsChannel);
    };
  }, [syncData, addComment, removeComment, addAttachment, removeAttachment, addNotification, currentUser?.id]);

  return { syncData };
}
