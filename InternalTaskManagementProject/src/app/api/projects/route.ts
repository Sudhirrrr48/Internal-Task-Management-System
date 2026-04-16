import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const { name, description, workspaceId, memberIds = [] } = await request.json();

    if (!name || !workspaceId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 1. Insert Project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        name,
        description,
        workspace_id: workspaceId,
      })
      .select()
      .single();

    if (projectError) throw projectError;

    // 2. Insert Project Members
    if (memberIds && memberIds.length > 0) {
      const projectMembersPayload = memberIds.map((userId: string) => ({
        project_id: project.id,
        user_id: userId,
      }));

      const { error: membersError } = await supabase
        .from('project_members')
        .insert(projectMembersPayload);

      if (membersError) {
        console.error('Failed to link project members:', membersError);
        // Continue anyway since the project itself succeeded, but ideally we'd transaction this.
      }
    }

    return NextResponse.json({ project });
  } catch (err: any) {
    console.error('Project creation error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
