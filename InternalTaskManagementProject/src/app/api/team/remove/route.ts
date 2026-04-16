import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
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
      .select('role, full_name')
      .eq('id', requester.id)
      .single();

    if (requesterProfile?.role !== 'Admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // 2. Fetch employee details for notification
    const { data: targetProfile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', userId)
      .single();

    if (!targetProfile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    // 3. Create Notification for the user before removal
    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'mention',
      title: 'Workspace Update',
      message: 'You have been removed from the GarunaCDX workspace.',
      is_read: false
    });

    // 4. Send Email (Placeholder / Log)
    console.log(`[EMAIL SEND] To: ${targetProfile.email} | Subject: Removed from GarunaCDX | Content: You have been removed from the GarunaCDX workspace by ${requesterProfile.full_name}.`);

    // 5. Remove User from Supabase Auth & Profiles
    // Note: Deleting from Auth usually cascades to Profiles if set up, 
    // but we'll do both to be sure.
    
    // First, delete profile record
    await supabase.from('profiles').delete().eq('id', userId);
    
    // Then, delete auth user
    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);

    if (deleteError) {
      console.error('Delete User Error:', deleteError);
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    return NextResponse.json({ message: 'User removed successfully' }, { status: 200 });

  } catch (error: any) {
    console.error('Internal Server Error in /api/team/remove:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred.' }, 
      { status: 500 }
    );
  }
}
