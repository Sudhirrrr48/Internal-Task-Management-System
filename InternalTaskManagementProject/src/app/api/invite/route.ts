import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, role = 'Employee', workspaceId } = body;

    // 1. Validate inputs
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }
    
    if (!workspaceId) {
      return NextResponse.json({ error: 'Workspace ID is required to invite a user' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 2. Use APP_URL env variable so invite links work from any device (not just localhost)
    const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    // 3. Send email invite via Auth Admin API
    const { data: inviteData, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${appUrl}/complete-profile`,
      data: { role, workspace_id: workspaceId } // Seed user metadata
    });

    if (inviteError) {
      console.error('inviteError:', inviteError);
      return NextResponse.json({ error: inviteError.message }, { status: 400 });
    }

    const user = inviteData?.user;

    // 4. Update the profiles table safely
    if (user) {
      // Check if profile already exists to prevent role overwriting (Admin security)
      const { data: existing } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (!existing) {
        // New user: Create profile with role
        await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: email,
            workspace_id: workspaceId,
            role: role,
            status: 'invited',
          });
      } else {
        // Existing user: ONLY update workspace if it's missing, NEVER touch role/name
        await supabase
          .from('profiles')
          .update({ workspace_id: workspaceId })
          .eq('id', user.id);
      }

      // 5. Add user to the 'General' project in this workspace
      const { data: project } = await supabase
        .from('projects')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('name', 'General')
        .single();

      if (project?.id) {
        // Insert user into project_members
        const { error: membersError } = await supabase
          .from('project_members')
          .insert({
            project_id: project.id,
            user_id: user.id,
          });
          
        if (membersError) {
          console.error('Failed to add user to the General project members:', membersError);
        }
      }
    }

    return NextResponse.json(
      { message: 'Invite sent successfully!', user: user }, 
      { status: 200 }
    );

  } catch (error: any) {
    console.error('Internal Server Error in /api/invite:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred.' }, 
      { status: 500 }
    );
  }
}
