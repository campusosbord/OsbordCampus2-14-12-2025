
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  console.log('=== IMPORT BACKUP START ===')
  
  try {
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

    // Validar que el request tenga contenido
    const requestBody = await req.json()
    console.log('📦 Request body structure:', typeof requestBody, Object.keys(requestBody || {}))

    if (!requestBody) {
      console.error('❌ No request body received')
      return new Response(
        JSON.stringify({
          success: false,
          error: 'No data received in request body'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Extraer datos del backup con validación robusta
    let actualData = null
    
    // Priorizar diferentes estructuras posibles
    if (requestBody.data && typeof requestBody.data === 'object') {
      actualData = requestBody.data
      console.log('📊 Using requestBody.data structure')
    } else if (requestBody.backupData && typeof requestBody.backupData === 'object') {
      if (requestBody.backupData.data) {
        actualData = requestBody.backupData.data
        console.log('📊 Using requestBody.backupData.data structure')
      } else {
        actualData = requestBody.backupData
        console.log('📊 Using requestBody.backupData structure')
      }
    } else {
      // Asumir que requestBody es directamente los datos
      actualData = requestBody
      console.log('📊 Using direct requestBody structure')
    }

    if (!actualData || typeof actualData !== 'object') {
      console.error('❌ Invalid data structure received')
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid data structure received'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('📊 Final data structure keys:', Object.keys(actualData))

    // Inicializar resultados de importación
    let importResults = {
      users: { imported: 0, updated: 0, errors: 0 },
      courses: { imported: 0, updated: 0, errors: 0 },
      modules: { imported: 0, updated: 0, errors: 0 },
      lessons: { imported: 0, updated: 0, errors: 0 },
      exams: { imported: 0, updated: 0, errors: 0 },
      exam_questions: { imported: 0, updated: 0, errors: 0 },
      live_classes: { imported: 0, updated: 0, errors: 0 },
      assignments: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      completions: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      lesson_progress: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      exam_attempts: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      exam_answers: { imported: 0, updated: 0, errors: 0 },
      course_timers: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      notifications: { imported: 0, updated: 0, errors: 0, reconciled_by_email: 0 },
      total_errors: []
    }

    // **USERS IMPORT**
    console.log('\n👥 === IMPORTING USERS ===')
    const users = actualData.users || []
    console.log(`👤 Found ${users.length} users to import`)

    for (const user of users) {
      if (!user || !user.email) {
        console.log('⚠️ Skipping invalid user:', user)
        importResults.users.errors++
        continue
      }

      console.log(`\n🔄 Processing user: ${user.email}`)
      
      try {
        // Normalizar email
        const normalizedEmail = user.email.toLowerCase().trim()
        
        // Verificar si el usuario ya existe
        const { data: existingUser, error: checkError } = await supabaseAdmin
          .from('profiles')
          .select('id, email, role')
          .eq('email', normalizedEmail)
          .maybeSingle()

        if (checkError) {
          console.error(`❌ Error checking existing user ${normalizedEmail}:`, checkError)
          importResults.users.errors++
          importResults.total_errors.push(`User check error: ${checkError.message}`)
          continue
        }

        if (existingUser) {
          console.log(`✅ User ${normalizedEmail} already exists, updating...`)
          
          // Actualizar perfil existente
          const { error: updateError } = await supabaseAdmin
            .from('profiles')
            .update({
              name: user.name || user.email,
              role: user.role || 'student',
              updated_at: new Date().toISOString()
            })
            .eq('id', existingUser.id)

          if (updateError) {
            console.error(`❌ Error updating user ${normalizedEmail}:`, updateError)
            importResults.users.errors++
            importResults.total_errors.push(`User update error: ${updateError.message}`)
          } else {
            console.log(`✅ User ${normalizedEmail} updated successfully`)
            importResults.users.updated++
          }
        } else {
          console.log(`➕ Creating new user: ${normalizedEmail}`)
          
          // Crear nuevo usuario
          const { data: createResult, error: createError } = await supabaseAdmin.functions.invoke('create-user', {
            body: {
              name: user.name || user.email,
              email: normalizedEmail,
              role: user.role || 'student',
              skipProfileCheck: true
            }
          })

          if (createError) {
            console.error(`❌ Error creating user ${normalizedEmail}:`, createError)
            importResults.users.errors++
            importResults.total_errors.push(`User creation error: ${createError.message}`)
          } else if (createResult?.error) {
            console.error(`❌ User creation response error for ${normalizedEmail}:`, createResult.error)
            importResults.users.errors++
            importResults.total_errors.push(`User creation response error: ${createResult.error}`)
          } else {
            console.log(`✅ User ${normalizedEmail} created successfully`)
            importResults.users.imported++
          }
        }
      } catch (userError) {
        console.error(`❌ Exception processing user ${user.email}:`, userError)
        importResults.users.errors++
        importResults.total_errors.push(`User processing exception: ${userError.message}`)
      }
    }

    // **COURSES IMPORT**
    console.log('\n📚 === IMPORTING COURSES ===')
    const courses = actualData.courses || []
    console.log(`📖 Found ${courses.length} courses to import`)

    for (const course of courses) {
      if (!course || !course.id || !course.title) {
        console.log('⚠️ Skipping invalid course:', course)
        importResults.courses.errors++
        continue
      }

      try {
        const { error: courseError } = await supabaseAdmin
          .from('courses')
          .upsert({
            id: course.id,
            title: course.title,
            description: course.description || '',
            instructor_id: course.instructor_id || course.instructor,
            published: course.published || false,
            duration: course.duration,
            category: course.category,
            cover_image: course.cover_image || course.coverImage || '',
            passing_grade: course.passing_grade || 70,
            created_at: course.created_at || course.createdAt || new Date().toISOString(),
            updated_at: course.updated_at || new Date().toISOString()
          })

        if (courseError) {
          console.error(`❌ Course import error for ${course.title}:`, courseError)
          importResults.courses.errors++
          importResults.total_errors.push(`Course error: ${courseError.message}`)
        } else {
          console.log(`✅ Course imported: ${course.title}`)
          importResults.courses.imported++
        }
      } catch (error) {
        console.error(`❌ Course processing error:`, error)
        importResults.courses.errors++
        importResults.total_errors.push(`Course processing error: ${error.message}`)
      }
    }

    // **MODULES IMPORT**
    console.log('\n📁 === IMPORTING MODULES ===')
    // Extraer módulos tanto de datos planos como anidados en cursos
    let modules = actualData.modules || []
    
    // Agregar módulos anidados de cursos
    if (courses.length > 0) {
      courses.forEach(course => {
        if (course.modules && Array.isArray(course.modules)) {
          modules = modules.concat(course.modules.map(module => ({
            ...module,
            course_id: course.id
          })))
        }
      })
    }
    
    console.log(`📂 Found ${modules.length} modules to import`)

    for (const module of modules) {
      if (!module || !module.id || !module.title) {
        console.log('⚠️ Skipping invalid module:', module)
        importResults.modules.errors++
        continue
      }

      try {
        const { error: moduleError } = await supabaseAdmin
          .from('modules')
          .upsert({
            id: module.id,
            title: module.title,
            description: module.description || '',
            course_id: module.course_id || module.courseId,
            order_index: module.order_index || module.orderIndex || 0,
            created_at: module.created_at || module.createdAt || new Date().toISOString(),
            updated_at: module.updated_at || new Date().toISOString()
          })

        if (moduleError) {
          console.error(`❌ Module import error:`, moduleError)
          importResults.modules.errors++
          importResults.total_errors.push(`Module error: ${moduleError.message}`)
        } else {
          console.log(`✅ Module imported: ${module.title}`)
          importResults.modules.imported++
        }
      } catch (error) {
        console.error(`❌ Module processing error:`, error)
        importResults.modules.errors++
        importResults.total_errors.push(`Module processing error: ${error.message}`)
      }
    }

    // **LESSONS IMPORT**
    console.log('\n📝 === IMPORTING LESSONS ===')
    // Extraer lecciones tanto de datos planos como anidados en módulos
    let lessons = actualData.lessons || []
    
    // Agregar lecciones anidadas de módulos
    if (modules.length > 0) {
      modules.forEach(module => {
        if (module.lessons && Array.isArray(module.lessons)) {
          lessons = lessons.concat(module.lessons.map(lesson => ({
            ...lesson,
            module_id: module.id
          })))
        }
      })
    }
    
    console.log(`📄 Found ${lessons.length} lessons to import`)

    for (const lesson of lessons) {
      if (!lesson || !lesson.id || !lesson.title) {
        console.log('⚠️ Skipping invalid lesson:', lesson)
        importResults.lessons.errors++
        continue
      }

      try {
        const { error: lessonError } = await supabaseAdmin
          .from('lessons')
          .upsert({
            id: lesson.id,
            title: lesson.title,
            description: lesson.description || '',
            content: lesson.content || '',
            module_id: lesson.module_id || lesson.moduleId,
            type: lesson.type || 'text',
            order_index: lesson.order_index || lesson.orderIndex || 0,
            duration: lesson.duration,
            video_url: lesson.video_url || lesson.videoUrl,
            image_url: lesson.image_url || lesson.imageUrl,
            created_at: lesson.created_at || lesson.createdAt || new Date().toISOString(),
            updated_at: lesson.updated_at || new Date().toISOString()
          })

        if (lessonError) {
          console.error(`❌ Lesson import error:`, lessonError)
          importResults.lessons.errors++
          importResults.total_errors.push(`Lesson error: ${lessonError.message}`)
        } else {
          console.log(`✅ Lesson imported: ${lesson.title}`)
          importResults.lessons.imported++
        }
      } catch (error) {
        console.error(`❌ Lesson processing error:`, error)
        importResults.lessons.errors++
        importResults.total_errors.push(`Lesson processing error: ${error.message}`)
      }
    }

    // **EXAMS IMPORT**
    console.log('\n🎯 === IMPORTING EXAMS ===')
    // Extraer exámenes tanto de datos planos como anidados en módulos
    let exams = actualData.exams || []
    
    // Agregar exámenes anidados de módulos
    if (modules.length > 0) {
      modules.forEach(module => {
        if (module.exams && Array.isArray(module.exams)) {
          exams = exams.concat(module.exams.map(exam => ({
            ...exam,
            module_id: module.id
          })))
        }
      })
    }
    
    console.log(`🎯 Found ${exams.length} exams to import`)

    for (const exam of exams) {
      if (!exam || !exam.id || !exam.title) {
        console.log('⚠️ Skipping invalid exam:', exam)
        importResults.exams.errors++
        continue
      }

      try {
        const { error: examError } = await supabaseAdmin
          .from('exams')
          .upsert({
            id: exam.id,
            title: exam.title,
            description: exam.description || '',
            module_id: exam.module_id || exam.moduleId,
            duration: exam.duration,
            max_attempts: exam.max_attempts || exam.maxAttempts || 3,
            order_index: exam.order_index || exam.orderIndex || 0,
            created_at: exam.created_at || exam.createdAt || new Date().toISOString(),
            updated_at: exam.updated_at || new Date().toISOString()
          })

        if (examError) {
          console.error(`❌ Exam import error:`, examError)
          importResults.exams.errors++
          importResults.total_errors.push(`Exam error: ${examError.message}`)
        } else {
          console.log(`✅ Exam imported: ${exam.title}`)
          importResults.exams.imported++
        }
      } catch (error) {
        console.error(`❌ Exam processing error:`, error)
        importResults.exams.errors++
        importResults.total_errors.push(`Exam processing error: ${error.message}`)
      }
    }

    // **EXAM QUESTIONS IMPORT**
    console.log('\n❓ === IMPORTING EXAM QUESTIONS ===')
    // CORRECCIÓN: Extraer preguntas tanto de datos planos como anidados en exámenes
    let examQuestions = actualData.exam_questions || actualData.examQuestions || []
    
    // CORRECCIÓN: Agregar preguntas anidadas de exámenes (buscar en exam_questions, no en questions)
    if (exams.length > 0) {
      exams.forEach(exam => {
        // CORRECCIÓN: Buscar en exam_questions en lugar de questions
        if (exam.exam_questions && Array.isArray(exam.exam_questions)) {
          console.log(`📋 Found ${exam.exam_questions.length} nested questions in exam ${exam.title}`)
          examQuestions = examQuestions.concat(exam.exam_questions.map(question => ({
            ...question,
            exam_id: exam.id
          })))
        }
        // También mantener compatibilidad con la estructura anterior
        else if (exam.questions && Array.isArray(exam.questions)) {
          console.log(`📋 Found ${exam.questions.length} questions in exam ${exam.title} (legacy format)`)
          examQuestions = examQuestions.concat(exam.questions.map(question => ({
            ...question,
            exam_id: exam.id
          })))
        }
      })
    }
    
    console.log(`❓ Found ${examQuestions.length} exam questions to import`)

    for (const question of examQuestions) {
      if (!question || !question.id || !question.question) {
        console.log('⚠️ Skipping invalid question:', question)
        importResults.exam_questions.errors++
        continue
      }

      try {
        const { error: questionError } = await supabaseAdmin
          .from('exam_questions')
          .upsert({
            id: question.id,
            question: question.question,
            type: question.type || 'multiple_choice',
            options: question.options || [],
            correct_answer: question.correct_answer || question.correctAnswer || '',
            points: question.points || 1,
            exam_id: question.exam_id || question.examId,
            order_index: question.order_index || question.orderIndex || 0,
            created_at: question.created_at || question.createdAt || new Date().toISOString()
          })

        if (questionError) {
          console.error(`❌ Question import error:`, questionError)
          importResults.exam_questions.errors++
          importResults.total_errors.push(`Question error: ${questionError.message}`)
        } else {
          console.log(`✅ Question imported for exam: ${question.exam_id}`)
          importResults.exam_questions.imported++
        }
      } catch (error) {
        console.error(`❌ Question processing error:`, error)
        importResults.exam_questions.errors++
        importResults.total_errors.push(`Question processing error: ${error.message}`)
      }
    }

    // **LIVE CLASSES IMPORT**
    console.log('\n🔴 === IMPORTING LIVE CLASSES ===')
    // Extraer clases en vivo tanto de datos planos como anidados en módulos
    let liveClasses = actualData.live_classes || actualData.liveClasses || []
    
    // Agregar clases en vivo anidadas de módulos
    if (modules.length > 0) {
      modules.forEach(module => {
        if (module.live_classes && Array.isArray(module.live_classes)) {
          liveClasses = liveClasses.concat(module.live_classes.map(liveClass => ({
            ...liveClass,
            module_id: module.id
          })))
        }
      })
    }
    
    console.log(`🔴 Found ${liveClasses.length} live classes to import`)

    for (const liveClass of liveClasses) {
      if (!liveClass || !liveClass.id || !liveClass.title) {
        console.log('⚠️ Skipping invalid live class:', liveClass)
        importResults.live_classes.errors++
        continue
      }

      try {
        const { error: liveClassError } = await supabaseAdmin
          .from('live_classes')
          .upsert({
            id: liveClass.id,
            title: liveClass.title,
            description: liveClass.description || '',
            course_id: liveClass.course_id || liveClass.courseId,
            module_id: liveClass.module_id || liveClass.moduleId,
            scheduled_date: liveClass.scheduled_date || liveClass.scheduledDate,
            scheduled_time: liveClass.scheduled_time || liveClass.scheduledTime,
            platform: liveClass.platform || 'zoom',
            meeting_link: liveClass.meeting_link || liveClass.meetingLink || '',
            notes: liveClass.notes || '',
            custom_platform_name: liveClass.custom_platform_name || liveClass.customPlatformName,
            order_index: liveClass.order_index || liveClass.orderIndex || 0,
            created_at: liveClass.created_at || liveClass.createdAt || new Date().toISOString(),
            updated_at: liveClass.updated_at || new Date().toISOString()
          })

        if (liveClassError) {
          console.error(`❌ Live class import error:`, liveClassError)
          importResults.live_classes.errors++
          importResults.total_errors.push(`Live class error: ${liveClassError.message}`)
        } else {
          console.log(`✅ Live class imported: ${liveClass.title}`)
          importResults.live_classes.imported++
        }
      } catch (error) {
        console.error(`❌ Live class processing error:`, error)
        importResults.live_classes.errors++
        importResults.total_errors.push(`Live class processing error: ${error.message}`)
      }
    }

    // **ASSIGNMENTS IMPORT**
    console.log('\n📋 === IMPORTING ASSIGNMENTS ===')
    const assignments = actualData.assignments || []
    console.log(`📋 Found ${assignments.length} assignments to import`)

    for (const assignment of assignments) {
      if (!assignment || !assignment.id) {
        console.log('⚠️ Skipping invalid assignment:', assignment)
        importResults.assignments.errors++
        continue
      }

      try {
        let studentId = assignment.student_id || assignment.studentId
        const courseId = assignment.course_id || assignment.courseId
        const studentEmail = assignment.student_email || assignment.studentEmail

        // Validar que tenemos los datos mínimos
        if (!studentId || !courseId) {
          console.log(`⚠️ Skipping assignment with missing data:`, { studentId, courseId })
          importResults.assignments.errors++
          continue
        }

        // Verificar que el estudiante existe
        const { data: studentCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', studentId)
          .maybeSingle()

        if (!studentCheck && studentEmail) {
          // Buscar por email
          const { data: studentByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', studentEmail)
            .maybeSingle()

          if (studentByEmail) {
            studentId = studentByEmail.id
            importResults.assignments.reconciled_by_email++
          } else {
            console.log(`❌ Student not found: ${studentEmail}`)
            importResults.assignments.errors++
            continue
          }
        }

        // Verificar que el curso existe
        const { data: courseCheck } = await supabaseAdmin
          .from('courses')
          .select('id')
          .eq('id', courseId)
          .maybeSingle()

        if (!courseCheck) {
          console.log(`❌ Course not found: ${courseId}`)
          importResults.assignments.errors++
          continue
        }

        const { error: assignmentError } = await supabaseAdmin
          .from('course_assignments')
          .upsert({
            id: assignment.id,
            student_id: studentId,
            course_id: courseId,
            student_email: studentEmail,
            status: assignment.status || 'active',
            expires_at: assignment.expires_at || assignment.expiresAt,
            duration_amount: assignment.duration_amount || assignment.durationAmount,
            duration_unit: assignment.duration_unit || assignment.durationUnit,
            assigned_at: assignment.assigned_at || assignment.assignedAt || new Date().toISOString(),
            created_at: assignment.created_at || assignment.createdAt || new Date().toISOString(),
            updated_at: assignment.updated_at || new Date().toISOString()
          })

        if (assignmentError) {
          console.error(`❌ Assignment import error:`, assignmentError)
          importResults.assignments.errors++
          importResults.total_errors.push(`Assignment error: ${assignmentError.message}`)
        } else {
          console.log(`✅ Assignment imported: ${assignment.id}`)
          importResults.assignments.imported++
        }
      } catch (error) {
        console.error(`❌ Assignment processing error:`, error)
        importResults.assignments.errors++
        importResults.total_errors.push(`Assignment processing error: ${error.message}`)
      }
    }

    // **COURSE COMPLETIONS IMPORT**
    console.log('\n🎓 === IMPORTING COURSE COMPLETIONS ===')
    const completions = actualData.progress?.courseCompletions || actualData.completions || []
    console.log(`🎓 Found ${completions.length} course completions to import`)

    for (const completion of completions) {
      if (!completion || !completion.id) {
        console.log('⚠️ Skipping invalid completion:', completion)
        importResults.completions.errors++
        continue
      }

      try {
        let studentId = completion.student_id || completion.studentId
        const courseId = completion.course_id || completion.courseId
        const studentEmail = completion.student_email || completion.studentEmail

        // Validar que tenemos los datos mínimos
        if (!studentId || !courseId) {
          console.log(`⚠️ Skipping completion with missing data:`, { studentId, courseId })
          importResults.completions.errors++
          continue
        }

        // Verificar que el estudiante existe
        const { data: studentCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', studentId)
          .maybeSingle()

        if (!studentCheck && studentEmail) {
          // Buscar por email
          const { data: studentByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', studentEmail)
            .maybeSingle()

          if (studentByEmail) {
            studentId = studentByEmail.id
            importResults.completions.reconciled_by_email++
          } else {
            console.log(`❌ Student not found: ${studentEmail}`)
            importResults.completions.errors++
            continue
          }
        }

        // Verificar que el curso existe
        const { data: courseCheck } = await supabaseAdmin
          .from('courses')
          .select('id')
          .eq('id', courseId)
          .maybeSingle()

        if (!courseCheck) {
          console.log(`❌ Course not found: ${courseId}`)
          importResults.completions.errors++
          continue
        }

        const { error: completionError } = await supabaseAdmin
          .from('course_completions')
          .upsert({
            id: completion.id,
            student_id: studentId,
            course_id: courseId,
            student_email: studentEmail,
            final_grade: completion.final_grade || completion.finalGrade || 0,
            completed_at: completion.completed_at || completion.completedAt || new Date().toISOString(),
            created_at: completion.created_at || completion.createdAt || new Date().toISOString(),
            hidden: completion.hidden || false
          })

        if (completionError) {
          console.error(`❌ Completion import error:`, completionError)
          importResults.completions.errors++
          importResults.total_errors.push(`Completion error: ${completionError.message}`)
        } else {
          console.log(`✅ Completion imported: ${completion.id}`)
          importResults.completions.imported++
        }
      } catch (error) {
        console.error(`❌ Completion processing error:`, error)
        importResults.completions.errors++
        importResults.total_errors.push(`Completion processing error: ${error.message}`)
      }
    }

    // **LESSON PROGRESS IMPORT**
    console.log('\n📚 === IMPORTING LESSON PROGRESS ===')
    const lessonProgress = actualData.progress?.lessonProgress || actualData.lessonProgress || []
    console.log(`📚 Found ${lessonProgress.length} lesson progress records to import`)

    for (const progress of lessonProgress) {
      if (!progress || !progress.id) {
        console.log('⚠️ Skipping invalid lesson progress:', progress)
        importResults.lesson_progress.errors++
        continue
      }

      try {
        let studentId = progress.student_id || progress.studentId
        const lessonId = progress.lesson_id || progress.lessonId
        const studentEmail = progress.student_email || progress.studentEmail

        // Validar que tenemos los datos mínimos
        if (!studentId || !lessonId) {
          console.log(`⚠️ Skipping lesson progress with missing data:`, { studentId, lessonId })
          importResults.lesson_progress.errors++
          continue
        }

        // Verificar que el estudiante existe
        const { data: studentCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', studentId)
          .maybeSingle()

        if (!studentCheck && studentEmail) {
          // Buscar por email
          const { data: studentByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', studentEmail)
            .maybeSingle()

          if (studentByEmail) {
            studentId = studentByEmail.id
            importResults.lesson_progress.reconciled_by_email++
          } else {
            console.log(`❌ Student not found: ${studentEmail}`)
            importResults.lesson_progress.errors++
            continue
          }
        }

        // Verificar que la lección existe
        const { data: lessonCheck } = await supabaseAdmin
          .from('lessons')
          .select('id')
          .eq('id', lessonId)
          .maybeSingle()

        if (!lessonCheck) {
          console.log(`❌ Lesson not found: ${lessonId}`)
          importResults.lesson_progress.errors++
          continue
        }

        const { error: progressError } = await supabaseAdmin
          .from('lesson_progress')
          .upsert({
            id: progress.id,
            student_id: studentId,
            lesson_id: lessonId,
            student_email: studentEmail,
            completed: progress.completed || false,
            completed_at: progress.completed_at || progress.completedAt,
            time_spent: progress.time_spent || progress.timeSpent || 0,
            created_at: progress.created_at || progress.createdAt || new Date().toISOString(),
            updated_at: progress.updated_at || new Date().toISOString()
          })

        if (progressError) {
          console.error(`❌ Lesson progress import error:`, progressError)
          importResults.lesson_progress.errors++
          importResults.total_errors.push(`Lesson progress error: ${progressError.message}`)
        } else {
          console.log(`✅ Lesson progress imported: ${progress.id}`)
          importResults.lesson_progress.imported++
        }
      } catch (error) {
        console.error(`❌ Lesson progress processing error:`, error)
        importResults.lesson_progress.errors++
        importResults.total_errors.push(`Lesson progress processing error: ${error.message}`)
      }
    }

    // **EXAM ATTEMPTS IMPORT**
    console.log('\n🎯 === IMPORTING EXAM ATTEMPTS ===')
    const examAttempts = actualData.progress?.examAttempts || actualData.examAttempts || []
    console.log(`🎯 Found ${examAttempts.length} exam attempts to import`)

    for (const attempt of examAttempts) {
      if (!attempt || !attempt.id) {
        console.log('⚠️ Skipping invalid exam attempt:', attempt)
        importResults.exam_attempts.errors++
        continue
      }

      try {
        let studentId = attempt.student_id || attempt.studentId
        const examId = attempt.exam_id || attempt.examId
        const studentEmail = attempt.student_email || attempt.studentEmail

        // Validar que tenemos los datos mínimos
        if (!studentId || !examId) {
          console.log(`⚠️ Skipping exam attempt with missing data:`, { studentId, examId })
          importResults.exam_attempts.errors++
          continue
        }

        // Verificar que el estudiante existe
        const { data: studentCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', studentId)
          .maybeSingle()

        if (!studentCheck && studentEmail) {
          // Buscar por email
          const { data: studentByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', studentEmail)
            .maybeSingle()

          if (studentByEmail) {
            studentId = studentByEmail.id
            importResults.exam_attempts.reconciled_by_email++
          } else {
            console.log(`❌ Student not found: ${studentEmail}`)
            importResults.exam_attempts.errors++
            continue
          }
        }

        // Verificar que el examen existe
        const { data: examCheck } = await supabaseAdmin
          .from('exams')
          .select('id')
          .eq('id', examId)
          .maybeSingle()

        if (!examCheck) {
          console.log(`❌ Exam not found: ${examId}`)
          importResults.exam_attempts.errors++
          continue
        }

        const { data: attemptData, error: attemptError } = await supabaseAdmin
          .from('exam_attempts')
          .upsert({
            id: attempt.id,
            student_id: studentId,
            exam_id: examId,
            student_email: studentEmail,
            attempt_number: attempt.attempt_number || attempt.attemptNumber || 1,
            status: attempt.status || 'completed',
            score: attempt.score || 0,
            percentage: attempt.percentage || 0,
            started_at: attempt.started_at || attempt.startedAt || new Date().toISOString(),
            completed_at: attempt.completed_at || attempt.completedAt,
            time_remaining: attempt.time_remaining || attempt.timeRemaining,
            last_activity: attempt.last_activity || attempt.lastActivity || new Date().toISOString(),
            created_at: attempt.created_at || attempt.createdAt || new Date().toISOString(),
            updated_at: attempt.updated_at || new Date().toISOString()
          })
          .select()
          .single()

        if (attemptError) {
          console.error(`❌ Exam attempt import error:`, attemptError)
          importResults.exam_attempts.errors++
          importResults.total_errors.push(`Exam attempt error: ${attemptError.message}`)
        } else {
          console.log(`✅ Exam attempt imported: ${attempt.id}`)
          importResults.exam_attempts.imported++

          // **EXAM ANSWERS IMPORT** (nested in attempts)
          if (attempt.answers && Array.isArray(attempt.answers)) {
            for (const answer of attempt.answers) {
              if (!answer || !answer.id) {
                console.log('⚠️ Skipping invalid exam answer:', answer)
                importResults.exam_answers.errors++
                continue
              }

              try {
                const { error: answerError } = await supabaseAdmin
                  .from('exam_answers')
                  .upsert({
                    id: answer.id,
                    attempt_id: attemptData.id,
                    question_id: answer.question_id || answer.questionId,
                    answer: answer.answer || '',
                    is_correct: answer.is_correct || answer.isCorrect || false,
                    created_at: answer.created_at || answer.createdAt || new Date().toISOString()
                  })

                if (answerError) {
                  console.error(`❌ Exam answer import error:`, answerError)
                  importResults.exam_answers.errors++
                  importResults.total_errors.push(`Exam answer error: ${answerError.message}`)
                } else {
                  console.log(`✅ Exam answer imported: ${answer.id}`)
                  importResults.exam_answers.imported++
                }
              } catch (error) {
                console.error(`❌ Exam answer processing error:`, error)
                importResults.exam_answers.errors++
                importResults.total_errors.push(`Exam answer processing error: ${error.message}`)
              }
            }
          }
        }
      } catch (error) {
        console.error(`❌ Exam attempt processing error:`, error)
        importResults.exam_attempts.errors++
        importResults.total_errors.push(`Exam attempt processing error: ${error.message}`)
      }
    }

    // **COURSE TIMERS IMPORT**
    console.log('\n⏱️ === IMPORTING COURSE TIMERS ===')
    const timers = actualData.timers || actualData.courseTimers || actualData.course_timers || []
    console.log(`⏱️ Found ${timers.length} timers to import`)

    for (const timer of timers) {
      if (!timer || !timer.id) {
        console.log('⚠️ Skipping invalid timer:', timer)
        importResults.course_timers.errors++
        continue
      }

      try {
        let studentId = timer.student_id || timer.studentId
        const courseId = timer.course_id || timer.courseId
        const totalTime = timer.total_time || timer.totalTime || 0
        const studentEmail = timer.student_email || timer.studentEmail

        // Validar que tenemos los datos mínimos
        if (!studentId || !courseId) {
          console.log(`⚠️ Skipping timer with missing data:`, { studentId, courseId })
          importResults.course_timers.errors++
          continue
        }

        // Verificar que el estudiante existe
        const { data: studentCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', studentId)
          .maybeSingle()

        if (!studentCheck && studentEmail) {
          // Buscar por email
          const { data: studentByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', studentEmail)
            .maybeSingle()

          if (studentByEmail) {
            studentId = studentByEmail.id
            importResults.course_timers.reconciled_by_email++
          } else {
            console.log(`❌ Student not found: ${studentEmail}`)
            importResults.course_timers.errors++
            continue
          }
        }

        // Verificar que el curso existe
        const { data: courseCheck } = await supabaseAdmin
          .from('courses')
          .select('id')
          .eq('id', courseId)
          .maybeSingle()

        if (!courseCheck) {
          console.log(`❌ Course not found: ${courseId}`)
          importResults.course_timers.errors++
          continue
        }

        const { error: timerError } = await supabaseAdmin
          .from('course_timers')
          .upsert({
            id: timer.id,
            student_id: studentId,
            course_id: courseId,
            total_time: totalTime,
            student_email: studentEmail,
            last_activity: timer.last_activity || new Date().toISOString(),
            created_at: timer.created_at || timer.createdAt || new Date().toISOString(),
            updated_at: timer.updated_at || new Date().toISOString()
          })

        if (timerError) {
          console.error(`❌ Timer import error:`, timerError)
          importResults.course_timers.errors++
          importResults.total_errors.push(`Timer error: ${timerError.message}`)
        } else {
          console.log(`✅ Timer imported: ${timer.id}`)
          importResults.course_timers.imported++
        }
      } catch (error) {
        console.error(`❌ Timer processing error:`, error)
        importResults.course_timers.errors++
        importResults.total_errors.push(`Timer processing error: ${error.message}`)
      }
    }

    // **NOTIFICATIONS IMPORT**
    console.log('\n📧 === IMPORTING NOTIFICATIONS ===')
    const notifications = actualData.notifications || []
    console.log(`📧 Found ${notifications.length} notifications to import`)

    for (const notification of notifications) {
      if (!notification || !notification.id) {
        console.log('⚠️ Skipping invalid notification:', notification)
        importResults.notifications.errors++
        continue
      }

      try {
        let recipientId = notification.recipient_id || notification.recipientId
        const recipientEmail = notification.recipient_email || notification.recipientEmail

        // Validar que tenemos los datos mínimos
        if (!recipientId) {
          console.log(`⚠️ Skipping notification with missing recipient:`, notification.id)
          importResults.notifications.errors++
          continue
        }

        // Verificar que el destinatario existe
        const { data: recipientCheck } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', recipientId)
          .maybeSingle()

        if (!recipientCheck && recipientEmail) {
          // Buscar por email
          const { data: recipientByEmail } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('email', recipientEmail)
            .maybeSingle()

          if (recipientByEmail) {
            recipientId = recipientByEmail.id
            importResults.notifications.reconciled_by_email++
          } else {
            console.log(`❌ Recipient not found: ${recipientEmail}`)
            importResults.notifications.errors++
            continue
          }
        }

        const { error: notificationError } = await supabaseAdmin
          .from('notifications')
          .upsert({
            id: notification.id,
            recipient_id: recipientId,
            recipient_email: recipientEmail,
            title: notification.title || '',
            message: notification.message || '',
            type: notification.type || 'info',
            assignment_id: notification.assignment_id || notification.assignmentId,
            course_completion_id: notification.course_completion_id || notification.courseCompletionId,
            read: notification.read || false,
            hidden: notification.hidden || false,
            created_at: notification.created_at || notification.createdAt || new Date().toISOString()
          })

        if (notificationError) {
          console.error(`❌ Notification import error:`, notificationError)
          importResults.notifications.errors++
          importResults.total_errors.push(`Notification error: ${notificationError.message}`)
        } else {
          console.log(`✅ Notification imported: ${notification.id}`)
          importResults.notifications.imported++
        }
      } catch (error) {
        console.error(`❌ Notification processing error:`, error)
        importResults.notifications.errors++
        importResults.total_errors.push(`Notification processing error: ${error.message}`)
      }
    }

    // **POST-IMPORT SYNCHRONIZATION**
    console.log('\n🔗 === POST-IMPORT SYNCHRONIZATION ===')
    try {
      const { error: syncError } = await supabaseAdmin.rpc('sync_all_existing_emails')
      if (syncError) {
        console.error('❌ Error in post-import sync:', syncError)
        importResults.total_errors.push(`Sync error: ${syncError.message}`)
      } else {
        console.log('✅ Post-import email synchronization completed')
      }
    } catch (syncError) {
      console.error('❌ Exception in post-import sync:', syncError)
      importResults.total_errors.push(`Sync exception: ${syncError.message}`)
    }

    console.log('\n✅ === IMPORT COMPLETED ===')
    console.log('Final results:', importResults)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Import completed successfully',
        results: importResults
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('❌ Import function error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
