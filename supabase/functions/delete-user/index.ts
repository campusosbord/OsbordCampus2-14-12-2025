
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('=== delete-user function START ===')
    
    // Create Supabase client with service role for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { userId } = await req.json()
    console.log('Deleting user:', userId)

    // Validate required fields
    if (!userId) {
      console.log('Validation failed: missing userId')
      return new Response(
        JSON.stringify({ 
          error: 'User ID is required',
          code: 'MISSING_USER_ID'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // First, try to delete from auth.users (this will cascade to profiles due to foreign key)
    console.log('Attempting to delete from auth.users...')
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    
    if (authError) {
      console.log('Auth delete failed, trying direct profile delete:', authError)
      
      // If admin API fails, delete from profiles directly
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .delete()
        .eq('id', userId)
        
      if (profileError) {
        console.error('Profile delete error:', profileError)
        return new Response(
          JSON.stringify({ 
            error: `Error deleting user profile: ${profileError.message}`,
            code: 'PROFILE_DELETE_ERROR'
          }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
      
      console.log('Profile deleted successfully (auth delete failed)')
      return new Response(
        JSON.stringify({ 
          success: true,
          message: 'User profile deleted successfully',
          warning: 'Auth user may still exist - manual cleanup may be needed'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('User deleted successfully from auth (profiles should cascade)')
    console.log('=== delete-user function SUCCESS ===')

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User deleted successfully'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Delete user function error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        details: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
