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
      affiliate: {
        Row: {
          created_at: string
          id: string
          referral_code: string
          total_earning: number
          total_withdrawn: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          referral_code: string
          total_earning?: number
          total_withdrawn?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          referral_code?: string
          total_earning?: number
          total_withdrawn?: number
          user_id?: string
        }
        Relationships: []
      }
      agents: {
        Row: {
          avg_rating: number
          bio: string | null
          created_at: string
          harga_per_hektar: number
          harga_per_relong: number
          id: string
          is_active: boolean
          jenis_peralatan: string
          jenis_servis: string[]
          lokasi_lat: number | null
          lokasi_lon: number | null
          nama: string
          negeri: string
          total_jobs: number
          user_id: string
        }
        Insert: {
          avg_rating?: number
          bio?: string | null
          created_at?: string
          harga_per_hektar?: number
          harga_per_relong?: number
          id?: string
          is_active?: boolean
          jenis_peralatan?: string
          jenis_servis?: string[]
          lokasi_lat?: number | null
          lokasi_lon?: number | null
          nama?: string
          negeri?: string
          total_jobs?: number
          user_id: string
        }
        Update: {
          avg_rating?: number
          bio?: string | null
          created_at?: string
          harga_per_hektar?: number
          harga_per_relong?: number
          id?: string
          is_active?: boolean
          jenis_peralatan?: string
          jenis_servis?: string[]
          lokasi_lat?: number | null
          lokasi_lon?: number | null
          nama?: string
          negeri?: string
          total_jobs?: number
          user_id?: string
        }
        Relationships: []
      }
      aktiviti: {
        Row: {
          created_at: string
          cycle_id: string
          id: string
          jenis: string
          kos: number
          nota: string | null
          tarikh: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cycle_id: string
          id?: string
          jenis?: string
          kos?: number
          nota?: string | null
          tarikh?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cycle_id?: string
          id?: string
          jenis?: string
          kos?: number
          nota?: string | null
          tarikh?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aktiviti_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "tanaman_cycle"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_messages: {
        Row: {
          admin_id: string
          created_at: string
          id: string
          lat: number | null
          lon: number | null
          message: string
          radius_km: number | null
          target_negeri: string | null
        }
        Insert: {
          admin_id: string
          created_at?: string
          id?: string
          lat?: number | null
          lon?: number | null
          message: string
          radius_km?: number | null
          target_negeri?: string | null
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: string
          lat?: number | null
          lon?: number | null
          message?: string
          radius_km?: number | null
          target_negeri?: string | null
        }
        Relationships: []
      }
      chat_history: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      commissions: {
        Row: {
          amount: number
          created_at: string
          id: string
          source_id: string | null
          status: string
          type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          source_id?: string | null
          status?: string
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          source_id?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      hasil: {
        Row: {
          created_at: string
          hasil_kg: number
          id: string
          keluasan: number
          pendapatan_rm: number
          user_id: string
        }
        Insert: {
          created_at?: string
          hasil_kg?: number
          id?: string
          keluasan?: number
          pendapatan_rm?: number
          user_id: string
        }
        Update: {
          created_at?: string
          hasil_kg?: number
          id?: string
          keluasan?: number
          pendapatan_rm?: number
          user_id?: string
        }
        Relationships: []
      }
      kos: {
        Row: {
          created_at: string
          id: string
          jenis: string
          jumlah_rm: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          jenis?: string
          jumlah_rm?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          jenis?: string
          jumlah_rm?: number
          user_id?: string
        }
        Relationships: []
      }
      ndvi_data: {
        Row: {
          created_at: string
          id: string
          koordinat: Json | null
          ndvi_value: number
          status: string
          tanah_id: string | null
          user_id: string
          zone_index: number
        }
        Insert: {
          created_at?: string
          id?: string
          koordinat?: Json | null
          ndvi_value?: number
          status?: string
          tanah_id?: string | null
          user_id: string
          zone_index?: number
        }
        Update: {
          created_at?: string
          id?: string
          koordinat?: Json | null
          ndvi_value?: number
          status?: string
          tanah_id?: string | null
          user_id?: string
          zone_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "ndvi_data_tanah_id_fkey"
            columns: ["tanah_id"]
            isOneToOne: false
            referencedRelation: "tanah"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          agent_id: string
          commission: number
          created_at: string
          earning: number
          harga: number
          id: string
          lokasi_lat: number | null
          lokasi_lon: number | null
          nota: string | null
          payment_intent_id: string | null
          payment_status: string
          servis: string
          status: string
          tarikh_kerja: string
          user_id: string
        }
        Insert: {
          agent_id: string
          commission?: number
          created_at?: string
          earning?: number
          harga?: number
          id?: string
          lokasi_lat?: number | null
          lokasi_lon?: number | null
          nota?: string | null
          payment_intent_id?: string | null
          payment_status?: string
          servis?: string
          status?: string
          tarikh_kerja?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          commission?: number
          created_at?: string
          earning?: number
          harga?: number
          id?: string
          lokasi_lat?: number | null
          lokasi_lon?: number | null
          nota?: string | null
          payment_intent_id?: string | null
          payment_status?: string
          servis?: string
          status?: string
          tarikh_kerja?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          jenis_sawah: string
          jenis_tanaman: string
          nama: string
          negeri: string
          pengalaman: number
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          jenis_sawah?: string
          jenis_tanaman?: string
          nama?: string
          negeri?: string
          pengalaman?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          jenis_sawah?: string
          jenis_tanaman?: string
          nama?: string
          negeri?: string
          pengalaman?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount: number
          created_at: string
          currency: string
          expires_at: string
          id: string
          is_active: boolean
          purchased_at: string
          stripe_session_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          purchased_at?: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          purchased_at?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          referred_user_id: string
          referrer_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          referred_user_id: string
          referrer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          referred_user_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          agent_id: string
          comment: string | null
          created_at: string
          id: string
          order_id: string | null
          rating: number
          user_id: string
        }
        Insert: {
          agent_id: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating?: number
          user_id: string
        }
        Update: {
          agent_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      scan_history: {
        Row: {
          cadangan: string | null
          created_at: string
          id: string
          image_url: string | null
          masalah: string | null
          user_id: string
        }
        Insert: {
          cadangan?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          masalah?: string | null
          user_id: string
        }
        Update: {
          cadangan?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          masalah?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tanah: {
        Row: {
          created_at: string
          id: string
          keluasan: number
          koordinat: Json | null
          nama_lot: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          keluasan?: number
          koordinat?: Json | null
          nama_lot?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          keluasan?: number
          koordinat?: Json | null
          nama_lot?: string
          user_id?: string
        }
        Relationships: []
      }
      tanaman_cycle: {
        Row: {
          created_at: string
          fasa_semasa: string
          id: string
          progress_percent: number
          status: string
          tanah_id: string | null
          tarikh_mula: string
          user_id: string
        }
        Insert: {
          created_at?: string
          fasa_semasa?: string
          id?: string
          progress_percent?: number
          status?: string
          tanah_id?: string | null
          tarikh_mula?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fasa_semasa?: string
          id?: string
          progress_percent?: number
          status?: string
          tanah_id?: string | null
          tarikh_mula?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tanaman_cycle_tanah_id_fkey"
            columns: ["tanah_id"]
            isOneToOne: false
            referencedRelation: "tanah"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet: {
        Row: {
          balance: number
          created_at: string
          id: string
          stripe_account_id: string | null
          total_earned: number
          total_withdrawn: number
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          stripe_account_id?: string | null
          total_earned?: number
          total_withdrawn?: number
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          stripe_account_id?: string | null
          total_earned?: number
          total_withdrawn?: number
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      zakat: {
        Row: {
          created_at: string
          hasil: number
          id: string
          kos: number
          user_id: string
          zakat_rm: number
        }
        Insert: {
          created_at?: string
          hasil?: number
          id?: string
          kos?: number
          user_id: string
          zakat_rm?: number
        }
        Update: {
          created_at?: string
          hasil?: number
          id?: string
          kos?: number
          user_id?: string
          zakat_rm?: number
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
