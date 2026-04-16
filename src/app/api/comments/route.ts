import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const { taskId, userId, content } = await request.json();

    if (!taskId || !userId || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    const { data: comment, error } = await supabase
      .from('comments')
      .insert({
        task_id: taskId,
        user_id: userId,
        content: content.trim()
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ comment });
  } catch (err: any) {
    console.error('Comment creation error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
