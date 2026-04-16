import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

// POST /api/tasks — create a task with multiple assignees
export async function POST(request: Request) {
  try {
    const { title, description, projectId, assigneeIds, assigneeId, priority, dueDate, creatorId } = await request.json();

    if (!title || !projectId || !creatorId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // Resolve final assignee list (support both old assigneeId and new assigneeIds)
    const finalAssignees: string[] = assigneeIds?.length
      ? assigneeIds
      : assigneeId ? [assigneeId] : [];

    // 1. Insert Task (primary assignee = first in list for backward compat)
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .insert({
        title,
        description,
        project_id: projectId,
        assigned_to: finalAssignees[0] || null,
        created_by: creatorId,
        priority: priority || 'Medium',
        status: 'Todo',
        due_date: dueDate || null,
      })
      .select()
      .single();

    if (taskError) throw taskError;

    // 2. Insert all assignees into junction table
    if (finalAssignees.length > 0) {
      const { error: assigneeError } = await supabase
        .from('task_assignees')
        .insert(finalAssignees.map(uid => ({ task_id: task.id, user_id: uid })));

      if (assigneeError) {
        console.warn('task_assignees insert warning:', assigneeError.message);
      }

      // 3. Create Notifications for all assignees
      await supabase.from('notifications').insert(
        finalAssignees.map(uid => ({
          user_id: uid,
          type: 'assignment',
          task_id: task.id,
          title: 'New Task Assigned',
          message: `You have been assigned to: ${title}`,
          link: `/tasks/${task.id}`
        }))
      );
    }

    return NextResponse.json({ task });
  } catch (err: any) {
    console.error('Task creation error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH /api/tasks — update task status (or other fields)
export async function PATCH(request: Request) {
  try {
    const { taskId, status, assigneeIds, userId } = await request.json();

    if (!taskId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const updates: Record<string, any> = {};

    if (status) {
      updates.status = status;
    }

    // Update the tasks table
    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId);

      if (error) throw error;
    }

    // Update multi-assignee list if provided
    if (assigneeIds !== undefined) {
      // Delete existing and re-insert
      await supabase.from('task_assignees').delete().eq('task_id', taskId);

      if (assigneeIds.length > 0) {
        await supabase
          .from('task_assignees')
          .insert(assigneeIds.map((uid: string) => ({ task_id: taskId, user_id: uid })));

        // Also update primary assignee on tasks table
        await supabase
          .from('tasks')
          .update({ assigned_to: assigneeIds[0] })
          .eq('id', taskId);
      }
    }

    // --- Notification Logic for status updates ---
    if (status && userId) {
      // 1. Fetch task and project info
      const { data: taskData } = await supabase
        .from('tasks')
        .select('title, project_id, created_by')
        .eq('id', taskId)
        .single();
      
      if (taskData) {
        const { data: projectData } = await supabase
          .from('projects')
          .select('workspace_id')
          .eq('id', taskData.project_id)
          .single();
        
        if (projectData) {
          // 2. Fetch all Admins and Managers in this workspace
          const { data: recipients } = await supabase
            .from('profiles')
            .select('id')
            .eq('workspace_id', projectData.workspace_id)
            .in('role', ['Admin', 'Manager']);
          
          if (recipients) {
            // Include task creator as well if they aren't admin/manager (optional, but good)
            const recipientIds = new Set(recipients.map(r => r.id));
            if (taskData.created_by) recipientIds.add(taskData.created_by);
            
            // Remove the person who made the change
            recipientIds.delete(userId);

            if (recipientIds.size > 0) {
              await supabase.from('notifications').insert(
                Array.from(recipientIds).map(rid => ({
                  user_id: rid,
                  type: 'update',
                  task_id: taskId,
                  title: 'Task Updated',
                  message: `Task "${taskData.title}" was updated to: ${status}`,
                  link: `/tasks/${taskId}`
                }))
              );
            }
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Task update error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
