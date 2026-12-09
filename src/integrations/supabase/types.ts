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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          agent_explanation: string | null
          agent_id: string | null
          contact_id: string | null
          conversation_id: string | null
          created_at: string
          description: string
          details: NonNullable<Json>
          email_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          agent_explanation?: string | null
          agent_id?: string | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          description: string
          details?: NonNullable<Json>
          email_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          agent_explanation?: string | null
          agent_id?: string | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          description?: string
          details?: NonNullable<Json>
          email_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "emails"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          alias: string
          avatar_url: string | null
          competencies: string | null
          created_at: string
          domain: string
          id: string
          model: string
          name: string
          objective: string | null
          personality: string | null
          role_title: string
          send_mode: string
          status: string
          tools: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alias: string
          avatar_url?: string | null
          competencies?: string | null
          created_at?: string
          domain?: string
          id?: string
          model?: string
          name: string
          objective?: string | null
          personality?: string | null
          role_title: string
          send_mode?: string
          status?: string
          tools?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          alias?: string
          avatar_url?: string | null
          competencies?: string | null
          created_at?: string
          domain?: string
          id?: string
          model?: string
          name?: string
          objective?: string | null
          personality?: string | null
          role_title?: string
          send_mode?: string
          status?: string
          tools?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          company: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          email: string
          enriched_by_agent_id: string | null
          id: string
          last_contact_at: string
          name: string | null
          notes: string | null
          phone: string | null
          role_title: string | null
          score: number
          sentiment: string
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          email: string
          enriched_by_agent_id?: string | null
          id?: string
          last_contact_at?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          role_title?: string | null
          score?: number
          sentiment?: string
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          email?: string
          enriched_by_agent_id?: string | null
          id?: string
          last_contact_at?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          role_title?: string | null
          score?: number
          sentiment?: string
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_enriched_by_agent_id_fkey"
            columns: ["enriched_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_id: string
          contact_id: string
          created_at: string
          id: string
          last_message_at: string
          status: string
          subject: string
          thread_ref: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          contact_id: string
          created_at?: string
          id?: string
          last_message_at?: string
          status?: string
          subject: string
          thread_ref?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          contact_id?: string
          created_at?: string
          id?: string
          last_message_at?: string
          status?: string
          subject?: string
          thread_ref?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      emails: {
        Row: {
          agent_id: string
          bcc: string[] | null
          body_html: string | null
          body_plain: string | null
          cc: string[] | null
          contact_id: string | null
          conversation_id: string | null
          created_at: string
          direction: string
          from_address: string
          from_name: string | null
          id: string
          in_reply_to: string | null
          is_archived: boolean
          is_read: boolean
          is_starred: boolean
          mailgun_message_id: string | null
          metadata: NonNullable<Json>
          references_header: string | null
          sent_at: string | null
          status: string
          subject: string
          to_address: string
          to_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          bcc?: string[] | null
          body_html?: string | null
          body_plain?: string | null
          cc?: string[] | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          direction: string
          from_address: string
          from_name?: string | null
          id?: string
          in_reply_to?: string | null
          is_archived?: boolean
          is_read?: boolean
          is_starred?: boolean
          mailgun_message_id?: string | null
          metadata?: NonNullable<Json>
          references_header?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          to_address: string
          to_name?: string | null
          user_id: string
        }
        Update: {
          agent_id?: string
          bcc?: string[] | null
          body_html?: string | null
          body_plain?: string | null
          cc?: string[] | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          direction?: string
          from_address?: string
          from_name?: string | null
          id?: string
          in_reply_to?: string | null
          is_archived?: boolean
          is_read?: boolean
          is_starred?: boolean
          mailgun_message_id?: string | null
          metadata?: NonNullable<Json>
          references_header?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          to_address?: string
          to_name?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emails_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_documents: {
        Row: {
          agent_id: string | null
          category: string
          content: string
          created_at: string
          id: string
          is_active: boolean
          metadata: NonNullable<Json>
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          category?: string
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string | null
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_documents_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      mailgun_webhook_events: {
        Row: {
          agent_id: string | null
          created_at: string
          event_type: string
          id: string
          mailgun_message_id: string | null
          payload: NonNullable<Json>
          recipient: string
          sender: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          mailgun_message_id?: string | null
          payload: NonNullable<Json>
          recipient: string
          sender?: string | null
          user_id?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          mailgun_message_id?: string | null
          payload?: NonNullable<Json>
          recipient?: string
          sender?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mailgun_webhook_events_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      peer_consultations: {
        Row: {
          consulted_agent_id: string
          contact_id: string | null
          created_at: string
          id: string
          query: string
          requester_agent_id: string
          response: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consulted_agent_id: string
          contact_id?: string | null
          created_at?: string
          id?: string
          query: string
          requester_agent_id: string
          response?: string | null
          status?: string
          user_id: string
        }
        Update: {
          consulted_agent_id?: string
          contact_id?: string | null
          created_at?: string
          id?: string
          query?: string
          requester_agent_id?: string
          response?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "peer_consultations_consulted_agent_id_fkey"
            columns: ["consulted_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peer_consultations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peer_consultations_requester_agent_id_fkey"
            columns: ["requester_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company_name: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          mailgun_api_key: string | null
          mailgun_domain: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          mailgun_api_key?: string | null
          mailgun_domain?: string | null
          updated_at?: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          mailgun_api_key?: string | null
          mailgun_domain?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      dashboard_kpis: {
        Row: {
          active_agents_count: number | null
          active_conversations_count: number | null
          opportunities_count: number | null
          processed_emails_count: number | null
          response_rate_percentage: number | null
          total_contacts_count: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      create_agent_with_audit: {
        Args: { p_agent: Json }
        Returns: {
          alias: string
          avatar_url: string | null
          competencies: string | null
          created_at: string
          domain: string
          id: string
          model: string
          name: string
          objective: string | null
          personality: string | null
          role_title: string
          send_mode: string
          status: string
          tools: string[]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "agents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ingest_inbound_email_for_agent: {
        Args: {
          p_agent_id: string
          p_body_html: string
          p_body_plain: string
          p_in_reply_to: string
          p_mailgun_message_id: string
          p_payload: Json
          p_recipient_email: string
          p_references: string
          p_sender_email: string
          p_sender_name: string
          p_subject: string
        }
        Returns: Json
      }
      manage_agent_with_audit: {
        Args: { p_action: string; p_agent?: Json; p_id: string }
        Returns: Json
      }
      prepare_outbound_mailgun_email: {
        Args: {
          p_agent_explanation?: string
          p_agent_id: string
          p_body_html: string
          p_body_plain: string
          p_in_reply_to?: string
          p_subject: string
          p_to_address: string
          p_to_name: string
        }
        Returns: Json
      }
      process_incoming_mailgun_email: {
        Args: {
          p_body_html: string
          p_body_plain: string
          p_in_reply_to?: string
          p_mailgun_message_id: string
          p_metadata?: Json
          p_recipient_email: string
          p_sender_email: string
          p_sender_name: string
          p_subject: string
        }
        Returns: Json
      }
      search_knowledge_base: {
        Args: {
          p_agent_id?: string
          p_category?: string
          p_limit?: number
          p_query: string
        }
        Returns: {
          agent_id: string
          category: string
          content: string
          created_at: string
          id: string
          relevance_score: number
          tags: string[]
          title: string
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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
