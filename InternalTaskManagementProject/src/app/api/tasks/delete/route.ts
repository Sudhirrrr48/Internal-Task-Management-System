import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get('id');

    if (!taskId) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 1. Verify that the requester is an Admin
    const { data: { user: requester }, error: authError } = await supabase.auth.getUser(
      request.headers.get('Authorization')?.split(' ')[1] || ''
    );

    if (authError || !requester) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: requesterProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', requester.id)
      .single();

    if (requesterProfile?.role !== 'Admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // 2. Fetch task details for notification before deletion
    const { data: task } = await supabase
      .from('tasks')
      .select('title, created_by')
      .eq('id', taskId)
      .single();

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const { data: assignees } = await supabase
      .from('task_assignees')
      .select('user_id')
      .eq('task_id', taskId);

    // 3. Collect all users to notify (Assignees + Creator)
    const usersToNotify = new Set<string>();
    if (task.created_by) usersToNotify.add(task.created_by);
    assignees?.forEach(a => usersToNotify.add(a.user_id));
    
    // Don't notify the admin themselves if they are the creator/assignee
    usersToNotify.delete(requester.id);

    if (usersToNotify.size > 0) {
      const notifications = Array.from(usersToNotify).map(uid => ({
        user_id: uid,
        type: 'mention',
        title: 'Task Deleted',
        message: `A task titled "${task.title}" has been deleted by Admin.`,
        is_read: false
      }));

      await supabase.from('notifications').insert(notifications);
    }

    // 4. Delete the task (cascades should handle assignees/comments/attachments)
    const { error: deleteError } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (deleteError) {
      console.error('Delete Task Error:', deleteError);
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    return NextResponse.json({ message: 'Task deleted successfully' }, { status: 200 });

  } catch (error: any) {
    console.error('Internal Server Error in /api/tasks/delete:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred.' }, 
      { status: 500 }
    );
  }
}
