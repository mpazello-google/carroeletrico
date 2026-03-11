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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      circuits: {
        Row: {
          created_at: string
          id: string
          name: string
          phase_a_max_current: number
          phase_b_max_current: number
          phase_c_max_current: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          phase_a_max_current?: number
          phase_b_max_current?: number
          phase_c_max_current?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phase_a_max_current?: number
          phase_b_max_current?: number
          phase_c_max_current?: number
          updated_at?: string
        }
        Relationships: []
      }
      devices: {
        Row: {
          circuit_id: string | null
          created_at: string
          device_id: string
          id: string
          last_seen: string | null
          name: string
          online: boolean
          updated_at: string
        }
        Insert: {
          circuit_id?: string | null
          created_at?: string
          device_id: string
          id?: string
          last_seen?: string | null
          name?: string
          online?: boolean
          updated_at?: string
        }
        Update: {
          circuit_id?: string | null
          created_at?: string
          device_id?: string
          id?: string
          last_seen?: string | null
          name?: string
          online?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "devices_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
        ]
      }
      loads: {
        Row: {
          created_at: string
          duration_hours: number
          end_time: string | null
          id: string
          predicted_start: string | null
          relay_id: string
          requested_current: number
          start_time: string | null
          status: Database["public"]["Enums"]["load_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          duration_hours: number
          end_time?: string | null
          id?: string
          predicted_start?: string | null
          relay_id: string
          requested_current: number
          start_time?: string | null
          status?: Database["public"]["Enums"]["load_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_hours?: number
          end_time?: string | null
          id?: string
          predicted_start?: string | null
          relay_id?: string
          requested_current?: number
          start_time?: string | null
          status?: Database["public"]["Enums"]["load_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "loads_relay_id_fkey"
            columns: ["relay_id"]
            isOneToOne: false
            referencedRelation: "relays"
            referencedColumns: ["id"]
          },
        ]
      }
      mqtt_config: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      relay_commands: {
        Row: {
          command: Json
          id: string
          relay_id: string
          sent_at: string
        }
        Insert: {
          command: Json
          id?: string
          relay_id: string
          sent_at?: string
        }
        Update: {
          command?: Json
          id?: string
          relay_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "relay_commands_relay_id_fkey"
            columns: ["relay_id"]
            isOneToOne: false
            referencedRelation: "relays"
            referencedColumns: ["id"]
          },
        ]
      }
      relay_phases: {
        Row: {
          id: string
          phase: Database["public"]["Enums"]["phase_type"]
          relay_id: string
        }
        Insert: {
          id?: string
          phase: Database["public"]["Enums"]["phase_type"]
          relay_id: string
        }
        Update: {
          id?: string
          phase?: Database["public"]["Enums"]["phase_type"]
          relay_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "relay_phases_relay_id_fkey"
            columns: ["relay_id"]
            isOneToOne: false
            referencedRelation: "relays"
            referencedColumns: ["id"]
          },
        ]
      }
      relay_status: {
        Row: {
          device_id: string
          id: string
          received_at: string
          status: Json
        }
        Insert: {
          device_id: string
          id?: string
          received_at?: string
          status: Json
        }
        Update: {
          device_id?: string
          id?: string
          received_at?: string
          status?: Json
        }
        Relationships: [
          {
            foreignKeyName: "relay_status_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      relays: {
        Row: {
          circuit_id: string | null
          created_at: string
          device_id: string
          enabled: boolean
          id: string
          max_current: number
          name: string
          phase_configuration: Database["public"]["Enums"]["phase_config"]
          relay_number: number
          state: boolean
          updated_at: string
          voltage: number
        }
        Insert: {
          circuit_id?: string | null
          created_at?: string
          device_id: string
          enabled?: boolean
          id?: string
          max_current?: number
          name?: string
          phase_configuration?: Database["public"]["Enums"]["phase_config"]
          relay_number: number
          state?: boolean
          updated_at?: string
          voltage?: number
        }
        Update: {
          circuit_id?: string | null
          created_at?: string
          device_id?: string
          enabled?: boolean
          id?: string
          max_current?: number
          name?: string
          phase_configuration?: Database["public"]["Enums"]["phase_config"]
          relay_number?: number
          state?: boolean
          updated_at?: string
          voltage?: number
        }
        Relationships: [
          {
            foreignKeyName: "relays_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relays_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      load_status:
        | "pending"
        | "scheduled"
        | "running"
        | "completed"
        | "rejected"
      phase_config: "mono" | "bi" | "tri"
      phase_type: "A" | "B" | "C"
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
      load_status: ["pending", "scheduled", "running", "completed", "rejected"],
      phase_config: ["mono", "bi", "tri"],
      phase_type: ["A", "B", "C"],
    },
  },
} as const
