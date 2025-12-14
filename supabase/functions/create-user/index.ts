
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
    console.log('=== create-user function START ===')
    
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

    const { name, email, role = 'student', password, skipProfileCheck = false } = await req.json()
    console.log('Creating user:', { email, role, hasPassword: !!password, skipProfileCheck })

    // Validate required fields
    if (!name || !email) {
      console.log('Validation failed: missing required fields')
      return new Response(
        JSON.stringify({ 
          error: 'Name and email are required',
          code: 'MISSING_FIELDS'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const userEmail = email.toLowerCase().trim()

    // Check if email already exists in profiles table (unless skipProfileCheck is true for imports)
    if (!skipProfileCheck) {
      console.log('Checking if email exists in profiles...')
      const { data: existingProfile, error: profileCheckError } = await supabaseAdmin
        .from('profiles')
        .select('email')
        .eq('email', userEmail)
        .single()

      if (profileCheckError && profileCheckError.code !== 'PGRST116') {
        console.error('Error checking existing profile:', profileCheckError)
        return new Response(
          JSON.stringify({ 
            error: 'Error checking existing user',
            code: 'DATABASE_ERROR'
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      if (existingProfile) {
        console.log('Email already exists in profiles table')
        return new Response(
          JSON.stringify({ 
            error: 'Un usuario con este email ya está registrado',
            code: 'EMAIL_EXISTS'
          }),
          { 
            status: 422, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    }

    // For imports, handle existing users differently
    if (skipProfileCheck) {
      console.log('Import mode: checking for existing auth users...')
      
      // Check if user exists in Auth
      const { data: existingAuthUsers, error: authListError } = await supabaseAdmin.auth.admin.listUsers()
      
      if (!authListError && existingAuthUsers?.users) {
        const existingAuthUser = existingAuthUsers.users.find(user => user.email === userEmail)
        
        if (existingAuthUser) {
          console.log('Found existing auth user during import:', userEmail)
          
          // Check if profile exists
          const { data: existingProfile } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('id', existingAuthUser.id)
            .single()
          
          if (!existingProfile) {
            console.log('Creating profile for existing auth user during import')
            
            // Use the safe profile creation function
            const { data: importProfileResult, error: importProfileError } = await supabaseAdmin
              .rpc('admin_create_user_profile_safe', {
                user_id: existingAuthUser.id,
                user_name: name,
                user_email: userEmail,
                user_role: role
              })

            if (importProfileError) {
              console.error('Failed to create profile for existing auth user:', importProfileError)
              return new Response(
                JSON.stringify({ 
                  error: `Error creating profile: ${importProfileError.message}`,
                  code: 'PROFILE_CREATE_ERROR'
                }),
                { 
                  status: 400, 
                  headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
                }
              )
            }

            if (importProfileResult?.success) {
              console.log('Profile created successfully for existing auth user:', importProfileResult.profile)
              return new Response(
                JSON.stringify({ 
                  success: true, 
                  user: importProfileResult.profile,
                  message: 'Usuario reparado exitosamente',
                  imported: true
                }),
                { 
                  headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
                }
              )
            } else {
              console.error('Profile creation failed:', importProfileResult)
              return new Response(
                JSON.stringify({ 
                  error: importProfileResult?.error || 'Unknown profile error',
                  code: importProfileResult?.code || 'PROFILE_ERROR'
                }),
                { 
                  status: 400, 
                  headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
                }
              )
            }
          } else {
            // User already exists completely
            return new Response(
              JSON.stringify({ 
                error: 'Usuario ya existe completamente',
                code: 'USER_EXISTS'
              }),
              { 
                status: 422, 
                headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
              }
            )
          }
        }
      }
    }

    // Check if user exists in Auth but not in profiles (orphaned auth user)
    console.log('Checking for orphaned auth users...')
    const { data: existingAuthUsers, error: authListError } = await supabaseAdmin.auth.admin.listUsers()
    
    let orphanedAuthUser = null
    if (!authListError && existingAuthUsers?.users) {
      orphanedAuthUser = existingAuthUsers.users.find(user => user.email === userEmail)
      
      if (orphanedAuthUser) {
        console.log('Found orphaned auth user, attempting cleanup...')
        try {
          await supabaseAdmin.auth.admin.deleteUser(orphanedAuthUser.id)
          console.log('Orphaned auth user cleaned up successfully')
        } catch (cleanupError) {
          console.error('Failed to cleanup orphaned auth user:', cleanupError)
          // Continue anyway for imports
          if (!skipProfileCheck) {
            return new Response(
              JSON.stringify({ 
                error: 'Usuario existe en sistema de autenticación. Contacte al administrador.',
                code: 'ORPHANED_AUTH_USER'
              }),
              { 
                status: 422, 
                headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
              }
            )
          }
        }
      }
    }

    // Create user in Supabase Auth
    const createUserPayload: any = {
      email: userEmail,
      email_confirm: true,
      user_metadata: {
        name: name
      }
    }

    if (password) {
      createUserPayload.password = password
    }

    console.log('Creating auth user...')
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser(createUserPayload)

    if (authError) {
      console.error('Auth user creation error:', authError)
      
      // Handle specific auth errors
      if (authError.message?.includes('already been registered')) {
        return new Response(
          JSON.stringify({ 
            error: 'Un usuario con este email ya está registrado',
            code: 'EMAIL_EXISTS'
          }),
          { 
            status: 422, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
      
      if (authError.message?.includes('password')) {
        return new Response(
          JSON.stringify({ 
            error: 'La contraseña no cumple con los requisitos mínimos',
            code: 'WEAK_PASSWORD'
          }),
          { 
            status: 422, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      return new Response(
        JSON.stringify({ 
          error: `Error al crear usuario: ${authError.message}`,
          code: 'AUTH_ERROR'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (!authData.user) {
      console.error('No user returned from auth creation')
      return new Response(
        JSON.stringify({ 
          error: 'No se pudo crear el usuario',
          code: 'AUTH_NO_USER'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('Auth user created successfully:', authData.user.id)

    // Create profile in profiles table using the safe function
    console.log('Creating profile with service role...')
    
    // Initialize variables
    let profileData, profileError
    
    // Use the safe profile creation function that handles duplicates
    const { data: profileResult, error: profileRpcError } = await supabaseAdmin
      .rpc('admin_create_user_profile_safe', {
        user_id: authData.user.id,
        user_name: name,
        user_email: userEmail,
        user_role: role
      })

    if (profileRpcError) {
      console.error('Profile RPC error:', profileRpcError)
      profileData = null
      profileError = profileRpcError
    } else if (profileResult?.success) {
      console.log('Profile operation successful:', profileResult.operation)
      profileData = profileResult.profile
      profileError = null
    } else {
      console.error('Profile operation failed:', profileResult)
      profileData = null
      profileError = { message: profileResult?.error || 'Unknown profile error', code: profileResult?.code || 'PROFILE_ERROR' }
    }

    if (profileError) {
      console.error('Profile creation error:', profileError)
      
      // Try to cleanup the auth user if profile creation fails
      try {
        await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
        console.log('Cleaned up auth user after profile creation failure')
      } catch (cleanupError) {
        console.error('Failed to cleanup auth user:', cleanupError)
      }
      
      return new Response(
        JSON.stringify({ 
          error: `Error al crear perfil de usuario: ${profileError.message}`,
          code: 'PROFILE_ERROR',
          details: profileError
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('Profile created successfully:', profileData)
    console.log('=== create-user function SUCCESS ===')

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: profileData,
        message: skipProfileCheck ? 'Usuario importado exitosamente' : 'Usuario creado exitosamente',
        imported: !!skipProfileCheck
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Create user function error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Error interno del servidor',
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
