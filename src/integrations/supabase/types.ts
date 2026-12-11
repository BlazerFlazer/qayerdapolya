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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      bot_users: {
        Row: {
          created_at: string
          first_name: string | null
          language: string
          telegram_id: number
          updated_at: string
          username: string | null
        }
        Insert: {
          created_at?: string
          first_name?: string | null
          language?: string
          telegram_id: number
          updated_at?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          first_name?: string | null
          language?: string
          telegram_id?: number
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          telegram_id: number
          venue_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          telegram_id: number
          venue_id: string
        }
        Update: {
          created_at?: string
          id?: string
          telegram_id?: number
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_telegram_id_fkey"
            columns: ["telegram_id"]
            isOneToOne: false
            referencedRelation: "bot_users"
            referencedColumns: ["telegram_id"]
          },
          {
            foreignKeyName: "favorites_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      match_participants: {
        Row: {
          display_name: string
          id: string
          joined_at: string
          match_id: string
          participant_kind: string
          telegram_id: number | null
          user_id: string | null
        }
        Insert: {
          display_name: string
          id?: string
          joined_at?: string
          match_id: string
          participant_kind: string
          telegram_id?: number | null
          user_id?: string | null
        }
        Update: {
          display_name?: string
          id?: string
          joined_at?: string
          match_id?: string
          participant_kind?: string
          telegram_id?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_participants_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          contact: string | null
          created_at: string
          host_kind: string
          host_name: string
          host_telegram_id: number | null
          host_user_id: string | null
          id: string
          notes: string | null
          players_needed: number
          scheduled_at: string
          status: string
          updated_at: string
          venue_id: string | null
        }
        Insert: {
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          contact?: string | null
          created_at?: string
          host_kind: string
          host_name: string
          host_telegram_id?: number | null
          host_user_id?: string | null
          id?: string
          notes?: string | null
          players_needed: number
          scheduled_at: string
          status?: string
          updated_at?: string
          venue_id?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["venue_category"]
          city?: string
          contact?: string | null
          created_at?: string
          host_kind?: string
          host_name?: string
          host_telegram_id?: number | null
          host_user_id?: string | null
          id?: string
          notes?: string | null
          players_needed?: number
          scheduled_at?: string
          status?: string
          updated_at?: string
          venue_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      venue_suggestions: {
        Row: {
          address: string
          admin_notes: string | null
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          created_at: string
          description: string | null
          id: string
          name: string
          phone: string
          price: string | null
          status: Database["public"]["Enums"]["suggestion_status"]
          submitted_by: string
          updated_at: string
        }
        Insert: {
          address: string
          admin_notes?: string | null
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          phone: string
          price?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          submitted_by: string
          updated_at?: string
        }
        Update: {
          address?: string
          admin_notes?: string | null
          category?: Database["public"]["Enums"]["venue_category"]
          city?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          phone?: string
          price?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          submitted_by?: string
          updated_at?: string
        }
        Relationships: []
      }
      venues: {
        Row: {
          address: string
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          features: string[]
          id: string
          is_published: boolean
          latitude: number | null
          longitude: number | null
          name: string
          owner_contact: string | null
          phone: string
          price: string
          updated_at: string
        }
        Insert: {
          address: string
          category: Database["public"]["Enums"]["venue_category"]
          city: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          features?: string[]
          id?: string
          is_published?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_contact?: string | null
          phone: string
          price: string
          updated_at?: string
        }
        Update: {
          address?: string
          category?: Database["public"]["Enums"]["venue_category"]
          city?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          features?: string[]
          id?: string
          is_published?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_contact?: string | null
          phone?: string
          price?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      suggestion_status: "pending" | "in_progress" | "accepted" | "declined"
      venue_category: "football" | "basketball"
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
      app_role: ["admin", "user"],
      suggestion_status: ["pending", "in_progress", "accepted", "declined"],
      venue_category: ["football", "basketball"],
    },
  },
} as const
