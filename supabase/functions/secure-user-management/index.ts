import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.52.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface UserUpdateData {
  id: string;
  name?: string;
  email?: string;
  role?: 'admin' | 'instructor' | 'student';
}

Deno.serve(async (req) => {
  console.log('🔒 Secure User Management function called');

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ Authentication failed:', userError);
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: corsHeaders }
      );
    }

    const { action, userData } = await req.json();
    console.log(`🔐 Processing ${action} action for user:`, userData?.id);

    // Get current user's profile with better error handling
    const { data: currentProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('❌ Failed to get current user profile:', profileError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to verify user permissions',
          details: profileError.message 
        }),
        { status: 403, headers: corsHeaders }
      );
    }

    if (!currentProfile) {
      console.error('❌ Current user profile not found:', user.id);
      return new Response(
        JSON.stringify({ error: 'User profile not found' }),
        { status: 403, headers: corsHeaders }
      );
    }

    console.log('✅ Current user role:', currentProfile.role);

    switch (action) {
      case 'update_user':
        return await handleUserUpdate(supabase, userData, currentProfile.role, user.id);
      
      default:
        console.error('❌ Invalid action:', action);
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: corsHeaders }
        );
    }

  } catch (error) {
    console.error('❌ Unexpected error in secure-user-management:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: corsHeaders }
    );
  }
});

async function handleUserUpdate(
  supabase: any, 
  userData: UserUpdateData, 
  currentUserRole: string,
  currentUserId: string
) {
  console.log('🔄 Processing user update request');

  try {
    // Only admins can update users
    if (currentUserRole !== 'admin') {
      console.error('❌ Non-admin attempted user update');
      return new Response(
        JSON.stringify({ error: 'Only administrators can update users' }),
        { status: 403, headers: corsHeaders }
      );
    }

    // Validate admin permissions for role changes
    if (userData.role) {
      // Prevent self-role modification
      if (currentUserId === userData.id) {
        console.error('❌ User attempted to modify their own role');
        return new Response(
          JSON.stringify({ error: 'Cannot modify your own role' }),
          { status: 403, headers: corsHeaders }
        );
      }
    }

    // First check if user exists
    const { data: existingUser, error: checkError } = await supabase
      .from('profiles')
      .select('id, name, email, role')
      .eq('id', userData.id)
      .maybeSingle();

    if (checkError) {
      console.error('❌ Error checking if user exists:', checkError);
      return new Response(
        JSON.stringify({ error: 'Error checking user existence' }),
        { status: 500, headers: corsHeaders }
      );
    }

    if (!existingUser) {
      console.error('❌ User not found:', userData.id);
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: corsHeaders }
      );
    }

    // Prepare update data
    const updateData: any = {};
    if (userData.name) updateData.name = userData.name;
    if (userData.email) updateData.email = userData.email;
    if (userData.role) updateData.role = userData.role;
    updateData.updated_at = new Date().toISOString();
    
    // Update user profile
    const { data, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', userData.id)
      .select()
      .single();

    if (error) {
      console.error('❌ Database update failed:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to update user' }),
        { status: 500, headers: corsHeaders }
      );
    }

    console.log('✅ User updated successfully');
    return new Response(
      JSON.stringify({ success: true, data }),
      { status: 200, headers: corsHeaders }
    );

  } catch (error) {
    console.error('❌ User update failed:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to update user' }),
      { status: 500, headers: corsHeaders }
    );
  }
}