export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      course_assignments: {
        Row: {
          assigned_at: string
          course_id: string
          created_at: string
          duration_amount: number | null
          duration_unit: string | null
          expires_at: string | null
          id: string
          status: Database["public"]["Enums"]["assignment_status"]
          student_email: string | null
          student_id: string
          updated_at: string
        }
        Insert: {
          assigned_at?: string
          course_id: string
          created_at?: string
          duration_amount?: number | null
          duration_unit?: string | null
          expires_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          student_email?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          assigned_at?: string
          course_id?: string
          created_at?: string
          duration_amount?: number | null
          duration_unit?: string | null
          expires_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          student_email?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_completions: {
        Row: {
          completed_at: string
          course_id: string
          created_at: string
          final_grade: number
          hidden: boolean | null
          id: string
          student_email: string | null
          student_id: string
        }
        Insert: {
          completed_at?: string
          course_id: string
          created_at?: string
          final_grade: number
          hidden?: boolean | null
          id?: string
          student_email?: string | null
          student_id: string
        }
        Update: {
          completed_at?: string
          course_id?: string
          created_at?: string
          final_grade?: number
          hidden?: boolean | null
          id?: string
          student_email?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_timers: {
        Row: {
          course_id: string
          created_at: string
          id: string
          last_activity: string | null
          student_email: string | null
          student_id: string
          total_time: number | null
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          last_activity?: string | null
          student_email?: string | null
          student_id: string
          total_time?: number | null
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          last_activity?: string | null
          student_email?: string | null
          student_id?: string
          total_time?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_timers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_timers_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string | null
          cover_image: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          instructor_id: string
          passing_grade: number | null
          published: boolean | null
          thumbnail: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          instructor_id: string
          passing_grade?: number | null
          published?: boolean | null
          thumbnail?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          instructor_id?: string
          passing_grade?: number | null
          published?: boolean | null
          thumbnail?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_answers: {
        Row: {
          answer: string
          attempt_id: string
          created_at: string
          id: string
          is_correct: boolean | null
          question_id: string
        }
        Insert: {
          answer: string
          attempt_id: string
          created_at?: string
          id?: string
          is_correct?: boolean | null
          question_id: string
        }
        Update: {
          answer?: string
          attempt_id?: string
          created_at?: string
          id?: string
          is_correct?: boolean | null
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "exam_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          attempt_number: number
          completed_at: string | null
          created_at: string
          exam_id: string
          id: string
          last_activity: string | null
          percentage: number | null
          score: number | null
          started_at: string
          status: Database["public"]["Enums"]["exam_attempt_status"]
          student_email: string | null
          student_id: string
          time_remaining: number | null
          updated_at: string
        }
        Insert: {
          attempt_number: number
          completed_at?: string | null
          created_at?: string
          exam_id: string
          id?: string
          last_activity?: string | null
          percentage?: number | null
          score?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["exam_attempt_status"]
          student_email?: string | null
          student_id: string
          time_remaining?: number | null
          updated_at?: string
        }
        Update: {
          attempt_number?: number
          completed_at?: string | null
          created_at?: string
          exam_id?: string
          id?: string
          last_activity?: string | null
          percentage?: number | null
          score?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["exam_attempt_status"]
          student_email?: string | null
          student_id?: string
          time_remaining?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions: {
        Row: {
          correct_answer: string
          created_at: string
          exam_id: string
          id: string
          options: Json | null
          order_index: number
          points: number | null
          question: string
          type: Database["public"]["Enums"]["question_type"]
        }
        Insert: {
          correct_answer: string
          created_at?: string
          exam_id: string
          id?: string
          options?: Json | null
          order_index: number
          points?: number | null
          question: string
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          correct_answer?: string
          created_at?: string
          exam_id?: string
          id?: string
          options?: Json | null
          order_index?: number
          points?: number | null
          question?: string
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          id: string
          max_attempts: number | null
          module_id: string
          order_index: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          max_attempts?: number | null
          module_id: string
          order_index: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          max_attempts?: number | null
          module_id?: string
          order_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exams_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          created_at: string
          id: string
          lesson_id: string
          student_email: string | null
          student_id: string
          time_spent: number | null
          updated_at: string
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id: string
          student_email?: string | null
          student_id: string
          time_spent?: number | null
          updated_at?: string
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id?: string
          student_email?: string | null
          student_id?: string
          time_spent?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          content: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          image_url: string | null
          module_id: string
          order_index: number
          title: string
          type: Database["public"]["Enums"]["lesson_type"]
          updated_at: string
          video_url: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          module_id: string
          order_index: number
          title: string
          type: Database["public"]["Enums"]["lesson_type"]
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          module_id?: string
          order_index?: number
          title?: string
          type?: Database["public"]["Enums"]["lesson_type"]
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      live_classes: {
        Row: {
          course_id: string
          created_at: string
          custom_platform_name: string | null
          description: string | null
          id: string
          meeting_link: string
          module_id: string
          notes: string | null
          order_index: number
          platform: Database["public"]["Enums"]["live_class_platform"]
          scheduled_date: string
          scheduled_time: string
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          custom_platform_name?: string | null
          description?: string | null
          id?: string
          meeting_link: string
          module_id: string
          notes?: string | null
          order_index: number
          platform: Database["public"]["Enums"]["live_class_platform"]
          scheduled_date: string
          scheduled_time: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          custom_platform_name?: string | null
          description?: string | null
          id?: string
          meeting_link?: string
          module_id?: string
          notes?: string | null
          order_index?: number
          platform?: Database["public"]["Enums"]["live_class_platform"]
          scheduled_date?: string
          scheduled_time?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_classes_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          order_index: number
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          order_index: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          order_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          assignment_id: string | null
          course_completion_id: string | null
          created_at: string
          hidden: boolean | null
          id: string
          message: string
          read: boolean | null
          recipient_email: string | null
          recipient_id: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
        }
        Insert: {
          assignment_id?: string | null
          course_completion_id?: string | null
          created_at?: string
          hidden?: boolean | null
          id?: string
          message: string
          read?: boolean | null
          recipient_email?: string | null
          recipient_id: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
        }
        Update: {
          assignment_id?: string | null
          course_completion_id?: string | null
          created_at?: string
          hidden?: boolean | null
          id?: string
          message?: string
          read?: boolean | null
          recipient_email?: string | null
          recipient_id?: string
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Relationships: [
          {
            foreignKeyName: "notifications_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "course_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_course_completion_id_fkey"
            columns: ["course_completion_id"]
            isOneToOne: false
            referencedRelation: "course_completions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          created_at: string
          email: string
          id: string
          name: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          email: string
          id: string
          name: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_user_profile: {
        Args: {
          user_id: string
          user_name: string
          user_email: string
          user_role?: Database["public"]["Enums"]["app_role"]
        }
        Returns: Json
      }
      admin_create_user_profile_safe: {
        Args: {
          user_id: string
          user_name: string
          user_email: string
          user_role?: Database["public"]["Enums"]["app_role"]
        }
        Returns: Json
      }
      block_remaining_exam_attempts: {
        Args: { p_exam_id: string; p_student_id: string; p_reason?: string }
        Returns: undefined
      }
      calculate_course_progress: {
        Args: { course_uuid: string; student_uuid: string }
        Returns: number
      }
      calculate_remaining_time: {
        Args: { attempt_id: string }
        Returns: number
      }
      check_data_integrity_after_import: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      cleanup_orphaned_records: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      clear_student_assignment_data: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: undefined
      }
      clear_student_course_data: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: undefined
      }
      clear_student_course_progress_preserve_completions: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: undefined
      }
      execute_import_reconciliation: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      find_student_by_email: {
        Args: { email_param: string }
        Returns: string
      }
      find_user_by_email: {
        Args: { email_param: string }
        Returns: string
      }
      get_comprehensive_student_progress: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: Json
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_student_course_progress_summary: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: Json
      }
      get_system_reconciliation_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin_secure: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_course_instructor: {
        Args: { course_uuid: string }
        Returns: boolean
      }
      is_enrolled_in_course: {
        Args: { course_uuid: string }
        Returns: boolean
      }
      is_exam_attempt_expired: {
        Args: { attempt_id: string }
        Returns: boolean
      }
      is_instructor: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_instructor_secure: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      reconnect_assignments_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconnect_course_completions_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconnect_course_timers_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconnect_exam_attempts_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconnect_lesson_progress_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconnect_notifications_by_email: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      should_allow_course_access: {
        Args: { student_uuid: string; course_uuid: string }
        Returns: boolean
      }
      sync_all_existing_emails: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      sync_assignment_statuses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_assignment_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_course_completions_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_course_timers_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_exam_attempts_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_lesson_progress_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_existing_notifications_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_exam_heartbeat: {
        Args: { attempt_id: string; remaining_seconds: number }
        Returns: undefined
      }
      update_exam_time_remaining: {
        Args: { attempt_id: string; remaining_seconds: number }
        Returns: undefined
      }
      update_expired_assignments: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      validate_all_email_consistency: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      validate_assignment_email_consistency: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      validate_import_dependencies: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "instructor" | "student"
      assignment_status: "active" | "completed" | "cancelled" | "expired"
      exam_attempt_status: "in_progress" | "completed" | "abandoned"
      lesson_type: "text" | "image" | "video"
      live_class_platform: "zoom" | "google-meet" | "discord" | "other"
      notification_type:
        | "course_completion"
        | "assignment_created"
        | "success"
        | "warning"
        | "info"
      question_type: "multiple_choice" | "true_false"
      user_role: "admin" | "instructor" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "instructor", "student"],
      assignment_status: ["active", "completed", "cancelled", "expired"],
      exam_attempt_status: ["in_progress", "completed", "abandoned"],
      lesson_type: ["text", "image", "video"],
      live_class_platform: ["zoom", "google-meet", "discord", "other"],
      notification_type: [
        "course_completion",
        "assignment_created",
        "success",
        "warning",
        "info",
      ],
      question_type: ["multiple_choice", "true_false"],
      user_role: ["admin", "instructor", "student"],
    },
  },
} as const
