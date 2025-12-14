
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      [_ in never]: never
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
      block_remaining_exam_attempts: {
        Args: {
          p_exam_id: string
          p_student_id: string
          p_reason?: string
        }
        Returns: undefined
      }
      calculate_remaining_time: {
        Args: {
          attempt_id: string
        }
        Returns: number
      }
      clear_student_assignment_data: {
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: undefined
      }
      clear_student_course_data: {
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: undefined
      }
      clear_student_course_progress_preserve_completions: {
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: undefined
      }
      create_assignment_notification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_course_completion_notification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      find_student_by_email: {
        Args: {
          email_param: string
        }
        Returns: string
      }
      find_user_by_email: {
        Args: {
          email_param: string
        }
        Returns: string
      }
      get_comprehensive_student_progress: {
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: Json
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_student_course_progress_summary: {
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: Json
      }
      handle_course_completion: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      handle_course_completion_improved: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      handle_course_completion_sync: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      is_admin_secure: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_course_instructor: {
        Args: {
          course_uuid: string
        }
        Returns: boolean
      }
      is_enrolled_in_course: {
        Args: {
          course_uuid: string
        }
        Returns: boolean
      }
      is_exam_attempt_expired: {
        Args: {
          attempt_id: string
        }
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
        Args: {
          student_uuid: string
          course_uuid: string
        }
        Returns: boolean
      }
      sync_assignment_email: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_assignment_statuses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_course_completions_email: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_course_timers_email: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_exam_attempts_email: {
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
      sync_lesson_progress_email: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_notifications_email: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_exam_heartbeat: {
        Args: {
          attempt_id: string
          remaining_seconds: number
        }
        Returns: undefined
      }
      update_exam_last_activity: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_exam_time_remaining: {
        Args: {
          attempt_id: string
          remaining_seconds: number
        }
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
      validate_role_change: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "instructor" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never
