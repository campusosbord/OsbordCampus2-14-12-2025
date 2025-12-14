import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify user and check admin role
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profileError || profile?.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { categories } = await req.json()

    // Define all available categories with estimated weights for progress calculation
    const allCategories = ['users', 'courses', 'assignments', 'progress', 'notifications', 'timers']
    const categoriesToExport = categories && categories.length > 0 ? categories : allCategories
    
    // Calculate category weights based on typical data complexity
    const categoryWeights = {
      users: 5,
      courses: 30,      // Most complex with nested data
      assignments: 5,
      progress: 25,     // Multiple tables with relations
      notifications: 3,
      timers: 2
    }
    
    const totalWeight = categoriesToExport.reduce((sum, cat) => sum + (categoryWeights[cat] || 1), 0)

    // Create a readable stream for real-time progress
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        let currentProgress = 0
        
        const sendProgress = (phase: string, category: string, percentage: number, details?: any) => {
          const progressData = {
            type: 'progress',
            phase,
            category,
            percentage: Math.min(Math.round(percentage), 100),
            details: details || {}
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(progressData)}\n\n`))
        }

        const sendData = (data: any) => {
          const finalData = {
            type: 'data',
            data: {
              version: '1.0',
              exportedAt: new Date().toISOString(),
              exportedBy: user.id,
              data
            }
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(finalData)}\n\n`))
        }

        try {
          const exportData: any = {}
          
          // Start processing indicator
          sendProgress('processing', 'initialization', 0, { message: 'Iniciando exportación...' })

          // Export Users
          if (categoriesToExport.includes('users')) {
            sendProgress('processing', 'users', currentProgress, { message: 'Exportando usuarios...' })
            
            // Add small delay to show progress metrics
            await new Promise(resolve => setTimeout(resolve, 100))
            
            const { data: profiles, error: profilesError } = await supabaseClient
              .from('profiles')
              .select('*')
              .order('created_at')
            
            if (profilesError) {
              console.error('Error fetching profiles:', profilesError)
              exportData.users = []
            } else {
              console.log(`Exported ${profiles?.length || 0} users`)
              exportData.users = profiles || []
            }
            
            currentProgress += (categoryWeights.users / totalWeight) * 70 // 70% of total for processing
            sendProgress('processing', 'users', currentProgress, { 
              message: `${exportData.users.length} usuarios exportados`,
              count: exportData.users.length 
            })
            
            // Add small delay between categories
            await new Promise(resolve => setTimeout(resolve, 150))
          }

          // Export Courses with related data
          if (categoriesToExport.includes('courses')) {
            sendProgress('processing', 'courses', currentProgress, { message: 'Exportando cursos...' })
            
            // Add delay for courses since it's the most complex
            await new Promise(resolve => setTimeout(resolve, 200))
            
            const { data: courses, error: coursesError } = await supabaseClient
              .from('courses')
              .select(`
                *,
                modules (
                  *,
                  lessons (*),
                  exams (
                    *,
                    exam_questions (*)
                  ),
                  live_classes (*)
                )
              `)
              .order('created_at')
            
            if (coursesError) {
              console.error('Error fetching courses:', coursesError)
              exportData.courses = []
            } else {
              console.log(`Exported ${courses?.length || 0} courses with full structure`)
              exportData.courses = courses || []
            }
            
            currentProgress += (categoryWeights.courses / totalWeight) * 70
            sendProgress('processing', 'courses', currentProgress, { 
              message: `${exportData.courses.length} cursos exportados`,
              count: exportData.courses.length 
            })
            
            await new Promise(resolve => setTimeout(resolve, 150))
          }

          // Export Assignments
          if (categoriesToExport.includes('assignments')) {
            sendProgress('processing', 'assignments', currentProgress, { message: 'Exportando asignaciones...' })
            
            const { data: assignments, error: assignmentsError } = await supabaseClient
              .from('course_assignments')
              .select('*')
              .order('created_at')
            
            if (assignmentsError) {
              console.error('Error fetching assignments:', assignmentsError)
              exportData.assignments = []
            } else {
              console.log(`Exported ${assignments?.length || 0} assignments`)
              exportData.assignments = assignments || []
            }
            
            currentProgress += (categoryWeights.assignments / totalWeight) * 70
            sendProgress('processing', 'assignments', currentProgress, { 
              message: `${exportData.assignments.length} asignaciones exportadas`,
              count: exportData.assignments.length 
            })
          }

          // Export Student Progress
          if (categoriesToExport.includes('progress')) {
            sendProgress('processing', 'progress', currentProgress, { message: 'Exportando progreso de estudiantes...' })
            
            const [lessonProgressResult, examAttemptsResult, courseCompletionsResult] = await Promise.all([
              supabaseClient.from('lesson_progress').select('*').order('created_at'),
              supabaseClient.from('exam_attempts').select('*, exam_answers (*)').order('created_at'),
              supabaseClient.from('course_completions').select('*').order('completed_at')
            ])

            const lessonProgress = lessonProgressResult.data || []
            const examAttempts = examAttemptsResult.data || []
            const courseCompletions = courseCompletionsResult.data || []

            if (lessonProgressResult.error) console.error('Error fetching lesson progress:', lessonProgressResult.error)
            if (examAttemptsResult.error) console.error('Error fetching exam attempts:', examAttemptsResult.error)
            if (courseCompletionsResult.error) console.error('Error fetching course completions:', courseCompletionsResult.error)

            console.log(`Exported progress: ${lessonProgress.length} lesson progress, ${examAttempts.length} exam attempts, ${courseCompletions.length} completions`)

            exportData.progress = {
              lessonProgress,
              examAttempts,
              courseCompletions
            }
            
            currentProgress += (categoryWeights.progress / totalWeight) * 70
            const totalProgressItems = lessonProgress.length + examAttempts.length + courseCompletions.length
            sendProgress('processing', 'progress', currentProgress, { 
              message: `${totalProgressItems} registros de progreso exportados`,
              count: totalProgressItems 
            })
          }

          // Export Notifications
          if (categoriesToExport.includes('notifications')) {
            sendProgress('processing', 'notifications', currentProgress, { message: 'Exportando notificaciones...' })
            
            const { data: notifications, error: notificationsError } = await supabaseClient
              .from('notifications')
              .select('*')
              .order('created_at')
            
            if (notificationsError) {
              console.error('Error fetching notifications:', notificationsError)
              exportData.notifications = []
            } else {
              console.log(`Exported ${notifications?.length || 0} notifications`)
              exportData.notifications = notifications || []
            }
            
            currentProgress += (categoryWeights.notifications / totalWeight) * 70
            sendProgress('processing', 'notifications', currentProgress, { 
              message: `${exportData.notifications.length} notificaciones exportadas`,
              count: exportData.notifications.length 
            })
          }

          // Export Timers
          if (categoriesToExport.includes('timers')) {
            sendProgress('processing', 'timers', currentProgress, { message: 'Exportando temporizadores...' })
            
            const { data: timers, error: timersError } = await supabaseClient
              .from('course_timers')
              .select('*')
              .order('created_at')
            
            if (timersError) {
              console.error('Error fetching timers:', timersError)
              exportData.timers = []
            } else {
              console.log(`Exported ${timers?.length || 0} timers`)
              exportData.timers = timers || []
            }
            
            currentProgress += (categoryWeights.timers / totalWeight) * 70
            sendProgress('processing', 'timers', currentProgress, { 
              message: `${exportData.timers.length} temporizadores exportados`,
              count: exportData.timers.length 
            })
          }

          // Processing completed, start download phase
          sendProgress('download', 'complete', 70, { message: 'Procesamiento completado. Iniciando descarga...' })
          console.log('Backup export data processing completed successfully')

          // Send the final data
          sendData(exportData)
          
          // Download complete
          sendProgress('download', 'complete', 100, { message: 'Descarga completada exitosamente' })
          
        } catch (error) {
          console.error('Export error:', error)
          const errorData = {
            type: 'error',
            error: 'Error durante la exportación',
            details: error.message
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(errorData)}\n\n`))
        } finally {
          controller.close()
        }
      }
    })

    return new Response(stream, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      }
    })

  } catch (error) {
    console.error('Export backup error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Error interno del servidor',
        details: error.message 
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    )
  }
})