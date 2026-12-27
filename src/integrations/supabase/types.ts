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
      activities: {
        Row: {
          album_id: string | null
          created_at: string
          id: string
          list_id: string | null
          rating: number | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          created_at?: string
          id?: string
          list_id?: string | null
          rating?: number | null
          type: string
          user_id: string
        }
        Update: {
          album_id?: string | null
          created_at?: string
          id?: string
          list_id?: string | null
          rating?: number | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      albums: {
        Row: {
          album_title: string
          apple_music_id: string
          artist_name: string
          artwork_url: string | null
          created_at: string
          id: string
          record_label: string | null
          slug: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          album_title: string
          apple_music_id: string
          artist_name: string
          artwork_url?: string | null
          created_at?: string
          id?: string
          record_label?: string | null
          slug: string
          year?: number | null
        }
        Update: {
          album_title?: string
          apple_music_id?: string
          artist_name?: string
          artwork_url?: string | null
          created_at?: string
          id?: string
          record_label?: string | null
          slug?: string
          year?: number | null
        }
        Relationships: []
      }
      artists: {
        Row: {
          apple_music_id: string
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          apple_music_id: string
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          apple_music_id?: string
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      email_broadcasts: {
        Row: {
          created_at: string
          created_by: string | null
          html: string
          id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          html: string
          id: string
          subject: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          html?: string
          id?: string
          subject?: string
        }
        Relationships: []
      }
      email_events: {
        Row: {
          created_at: string
          detail: NonNullable<Json>
          event: string
          id: number
          provider_event_id: string | null
          queue_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: NonNullable<Json>
          event: string
          id?: never
          provider_event_id?: string | null
          queue_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: NonNullable<Json>
          event?: string
          id?: never
          provider_event_id?: string | null
          queue_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_events_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "email_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      email_queue: {
        Row: {
          attempts: number
          category: string
          created_at: string
          delivery_status: string | null
          delivery_updated_at: string | null
          id: string
          idempotency_key: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          props: NonNullable<Json>
          rendered_payload: Json | null
          resend_id: string | null
          sent_at: string | null
          status: string
          subject: string | null
          template: string
          to_email: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          category: string
          created_at?: string
          delivery_status?: string | null
          delivery_updated_at?: string | null
          id?: string
          idempotency_key: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          props?: NonNullable<Json>
          rendered_payload?: Json | null
          resend_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          template: string
          to_email: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          category?: string
          created_at?: string
          delivery_status?: string | null
          delivery_updated_at?: string | null
          id?: string
          idempotency_key?: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          props?: NonNullable<Json>
          rendered_payload?: Json | null
          resend_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          template?: string
          to_email?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_settings: {
        Row: {
          broadcast_ttl_minutes: number
          id: boolean
          lease_id: string | null
          lease_until: string | null
          max_attempts: number
          paused_until: string | null
          send_delay_ms: number
          transactional_ttl_minutes: number
          updated_at: string
          worker_token: string
          worker_url: string
        }
        ComputedFields: never
        Insert: {
          broadcast_ttl_minutes?: number
          id?: boolean
          lease_id?: string | null
          lease_until?: string | null
          max_attempts?: number
          paused_until?: string | null
          send_delay_ms?: number
          transactional_ttl_minutes?: number
          updated_at?: string
          worker_token?: string
          worker_url: string
        }
        Update: {
          broadcast_ttl_minutes?: number
          id?: boolean
          lease_id?: string | null
          lease_until?: string | null
          max_attempts?: number
          paused_until?: string | null
          send_delay_ms?: number
          transactional_ttl_minutes?: number
          updated_at?: string
          worker_token?: string
          worker_url?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          created_at: string
          email: string
          reason: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          reason: string
          source?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          reason?: string
          source?: string | null
        }
        Relationships: []
      }
      email_unsubscribe_links: {
        Row: {
          created_at: string
          email: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          token?: string
        }
        Update: {
          created_at?: string
          email?: string
          token?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower: string
          following: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower: string
          following: string
          id?: string
        }
        Update: {
          created_at?: string
          follower?: string
          following?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_fkey"
            columns: ["follower"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_fkey"
            columns: ["following"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      list_items: {
        Row: {
          album_id: string
          created_at: string
          id: string
          list_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          album_id: string
          created_at?: string
          id?: string
          list_id: string
          position?: number
        }
        Update: {
          album_id?: string
          created_at?: string
          id?: string
          list_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "list_items_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          slug: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          slug: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          slug?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          first_name: string | null
          id: string
          last_name: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          username?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          album_id: string
          body: string | null
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          body?: string | null
          created_at?: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          album_id?: string
          body?: string | null
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      statuses: {
        Row: {
          album_id: string
          created_at: string
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          created_at?: string
          id?: string
          type: string
          user_id: string
        }
        Update: {
          album_id?: string
          created_at?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "statuses_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statuses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_email_webhook: {
        Args: {
          p_detail: Json
          p_event: string
          p_event_id: string
          p_recipients: string[]
          p_resend_id: string
          p_suppression: string
        }
        Returns: boolean
      }
      claim_email_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          category: string
          created_at: string
          delivery_status: string | null
          delivery_updated_at: string | null
          id: string
          idempotency_key: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          props: NonNullable<Json>
          rendered_payload: Json | null
          resend_id: string | null
          sent_at: string | null
          status: string
          subject: string | null
          template: string
          to_email: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "email_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_acquire_lease: { Args: { p_lease_id: string }; Returns: boolean }
      email_delivery_rank: { Args: { p_status: string }; Returns: number }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      email_queue_sleep: { Args: Record<PropertyKey, never>; Returns: boolean }
      email_release_lease: { Args: { p_lease_id: string }; Returns: undefined }
      email_transition: {
        Args: { p_detail: Json; p_event: string; p_id: string; p_patch: Json }
        Returns: undefined
      }
      enqueue_broadcast: {
        Args: { p_broadcast_id: string; p_user_ids?: string[] }
        Returns: {
          queued: number
          recipients: number
          suppressed: number
        }[]
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      enqueue_email_job: {
        Args: {
          p_category: string
          p_email: string
          p_key: string
          p_props: Json
          p_template: string
          p_user_id?: string
        }
        Returns: string
      }
      enqueue_password_reset: {
        Args: {
          p_email: string
          p_key: string
          p_reset_link: string
          p_token: string
          p_user_id: string
        }
        Returns: boolean
      }
      generate_album_slug: {
        Args: { album_title: string; artist_name: string }
        Returns: string
      }
      generate_artist_slug: { Args: { artist_name: string }; Returns: string }
      generate_list_slug: {
        Args: { list_title: string; list_user_id: string }
        Returns: string
      }
      get_auth_user_by_email: {
        Args: { p_email: string }
        Returns: {
          created_at: string
          email: string
          id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
