export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_status_config: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      admin_tasks: {
        Row: {
          assignee: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          created_by_operator: string | null
          done: boolean
          due_date: string | null
          id: string
          notes: string | null
          priority: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          created_by_operator?: string | null
          done?: boolean
          due_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          created_by_operator?: string | null
          done?: boolean
          due_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      call_reminders: {
        Row: {
          assigned_operator: string | null
          call_date: string
          call_time: string
          completed: boolean | null
          created_at: string
          id: string
          notes: string | null
          submission_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_operator?: string | null
          call_date: string
          call_time: string
          completed?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          submission_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_operator?: string | null
          call_date?: string
          call_time?: string
          completed?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          submission_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_reminders_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      car_matches: {
        Row: {
          car_id: string
          created_at: string
          id: string
          image_url: string | null
          price: number | null
          seen: boolean
          submission_id: string
          title: string
          url: string | null
          wish_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          price?: number | null
          seen?: boolean
          submission_id: string
          title: string
          url?: string | null
          wish_id: string
          year?: number | null
        }
        Update: {
          car_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          price?: number | null
          seen?: boolean
          submission_id?: string
          title?: string
          url?: string | null
          wish_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "car_matches_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_matches_wish_id_fkey"
            columns: ["wish_id"]
            isOneToOne: false
            referencedRelation: "car_wishes"
            referencedColumns: ["id"]
          },
        ]
      }
      car_wishes: {
        Row: {
          active: boolean
          created_at: string
          id: string
          make: string
          model: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          make: string
          model?: string | null
          submission_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          make?: string
          model?: string | null
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_wishes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          amount: string | null
          assigned_to: string | null
          brand: string | null
          created_at: string
          deleted_at: string | null
          email: string
          fb_ad_id: string | null
          fb_ad_name: string | null
          fb_adset_name: string | null
          fb_campaign_name: string | null
          fb_field_data: Json | null
          fb_form_id: string | null
          fb_form_name: string | null
          fb_lead_id: string | null
          fb_platform: string | null
          id: string
          loan_period: string | null
          loan_type: string | null
          name: string | null
          next_action: string | null
          page_id: string | null
          phone: string
          source: string | null
          status: string | null
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: string | null
          assigned_to?: string | null
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          email: string
          fb_ad_id?: string | null
          fb_ad_name?: string | null
          fb_adset_name?: string | null
          fb_campaign_name?: string | null
          fb_field_data?: Json | null
          fb_form_id?: string | null
          fb_form_name?: string | null
          fb_lead_id?: string | null
          fb_platform?: string | null
          id?: string
          loan_period?: string | null
          loan_type?: string | null
          name?: string | null
          next_action?: string | null
          page_id?: string | null
          phone: string
          source?: string | null
          status?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          amount?: string | null
          assigned_to?: string | null
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          fb_ad_id?: string | null
          fb_ad_name?: string | null
          fb_adset_name?: string | null
          fb_campaign_name?: string | null
          fb_field_data?: Json | null
          fb_form_id?: string | null
          fb_form_name?: string | null
          fb_lead_id?: string | null
          fb_platform?: string | null
          id?: string
          loan_period?: string | null
          loan_type?: string | null
          name?: string | null
          next_action?: string | null
          page_id?: string | null
          phone?: string
          source?: string | null
          status?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          adset_name: string | null
          budget: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          raw: Json | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adset_name?: string | null
          budget?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          raw?: Json | null
          source?: string
          updated_at?: string
        }
        Update: {
          adset_name?: string | null
          budget?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          raw?: Json | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_event_log: {
        Row: {
          brand: string | null
          created_at: string
          event_type: string
          fb_lead_id: string | null
          id: string
          message: string | null
          page_id: string | null
          status: string
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          event_type: string
          fb_lead_id?: string | null
          id?: string
          message?: string | null
          page_id?: string | null
          status: string
          submission_id?: string | null
        }
        Update: {
          brand?: string | null
          created_at?: string
          event_type?: string
          fb_lead_id?: string | null
          id?: string
          message?: string | null
          page_id?: string | null
          status?: string
          submission_id?: string | null
        }
        Relationships: []
      }
      meta_oauth_states: {
        Row: {
          created_at: string
          expires_at: string
          redirect_to: string | null
          state: string
          used_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          redirect_to?: string | null
          state: string
          used_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          redirect_to?: string | null
          state?: string
          used_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      meta_page_tokens: {
        Row: {
          access_token: string
          brand: string | null
          connected_at: string
          connected_by: string | null
          created_at: string
          expires_at: string | null
          health_error: string | null
          health_status: string | null
          id: string
          last_verified_at: string | null
          page_id: string
          page_name: string | null
          revoked_at: string | null
          scopes: string[]
          subscribed_fields: string[] | null
          token_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          brand?: string | null
          connected_at?: string
          connected_by?: string | null
          created_at?: string
          expires_at?: string | null
          health_error?: string | null
          health_status?: string | null
          id?: string
          last_verified_at?: string | null
          page_id: string
          page_name?: string | null
          revoked_at?: string | null
          scopes?: string[]
          subscribed_fields?: string[] | null
          token_type?: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          brand?: string | null
          connected_at?: string
          connected_by?: string | null
          created_at?: string
          expires_at?: string | null
          health_error?: string | null
          health_status?: string | null
          id?: string
          last_verified_at?: string | null
          page_id?: string
          page_name?: string | null
          revoked_at?: string | null
          scopes?: string[]
          subscribed_fields?: string[] | null
          token_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_webhook_events: {
        Row: {
          attempts: number
          brand: string | null
          comment_id: string | null
          field: string | null
          id: string
          last_attempt_at: string | null
          last_error: string | null
          leadgen_id: string | null
          page_id: string | null
          payload: NonNullable<Json>
          processed_at: string | null
          received_at: string
          status: string
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          brand?: string | null
          comment_id?: string | null
          field?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          leadgen_id?: string | null
          page_id?: string | null
          payload: NonNullable<Json>
          processed_at?: string | null
          received_at?: string
          status?: string
          submission_id?: string | null
        }
        Update: {
          attempts?: number
          brand?: string | null
          comment_id?: string | null
          field?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          leadgen_id?: string | null
          page_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          received_at?: string
          status?: string
          submission_id?: string | null
        }
        Relationships: []
      }
      operator_time: {
        Row: {
          created_at: string
          date: string
          id: string
          operator: string
          seconds: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          operator: string
          seconds?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          operator?: string
          seconds?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved: boolean
          created_at: string
          display_name: string | null
          email: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          display_name?: string | null
          email: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved?: boolean
          created_at?: string
          display_name?: string | null
          email?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      submission_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          submission_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          submission_id: string
          user_id?: string | null
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          submission_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      work_hours: {
        Row: {
          created_at: string
          date: string
          hours: number
          id: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          hours: number
          id?: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          hours?: number
          id?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      handoff_client: {
        Args: {
          p_operator: string
          p_recipient: string
          p_submission_id: string
        }
        Returns: undefined
      }
      increment_operator_time: {
        Args: { _operator: string; _seconds: number }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_approved: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
