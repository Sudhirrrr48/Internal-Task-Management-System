import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

// POST /api/attachments  — upload file + record metadata
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const taskId = formData.get('taskId') as string | null;
    const userId = formData.get('userId') as string | null;

    if (!file || !taskId || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // Build a unique storage path
    const ext = file.name.split('.').pop();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${taskId}/${Date.now()}_${safeName}`;

    // Upload to Supabase Storage
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from('task-attachments')
      .upload(storagePath, arrayBuffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) throw uploadError;

    // Record metadata in attachments table
    const { data: attachment, error: dbError } = await supabase
      .from('attachments')
      .insert({
        task_id: taskId,
        uploaded_by: userId,
        file_name: file.name,
        file_size: file.size,
        file_type: file.type || 'application/octet-stream',
        storage_path: storagePath,
      })
      .select()
      .single();

    if (dbError) throw dbError;

    return NextResponse.json({ attachment });
  } catch (err: any) {
    console.error('Attachment upload error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/attachments?id=xxx  — remove file + DB record
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const supabase = getServiceSupabase();

    // Get the attachment first to know the storage path
    const { data: att } = await supabase.from('attachments').select('storage_path').eq('id', id).single();
    if (att) {
      await supabase.storage.from('task-attachments').remove([att.storage_path]);
    }

    const { error } = await supabase.from('attachments').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Attachment delete error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
