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
      activities: {
        Row: {
          client_id: string
          created_at: string
          descricao: string | null
          id: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          tipo: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      age_factors: {
        Row: {
          fator: number
          idade: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          fator: number
          idade: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          fator?: number
          idade?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      client_ai_analyses: {
        Row: {
          applied_at: string | null
          attachment_id: string | null
          campos_aplicados: number
          client_id: string
          contratos_aplicados: number
          created_at: string
          erro: string | null
          file_name: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          attachment_id?: string | null
          campos_aplicados?: number
          client_id: string
          contratos_aplicados?: number
          created_at?: string
          erro?: string | null
          file_name: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          attachment_id?: string | null
          campos_aplicados?: number
          client_id?: string
          contratos_aplicados?: number
          created_at?: string
          erro?: string | null
          file_name?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_ai_analyses_attachment_id_fkey"
            columns: ["attachment_id"]
            isOneToOne: false
            referencedRelation: "client_attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ai_analyses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_attachments: {
        Row: {
          categoria: string
          client_id: string
          created_at: string
          file_name: string
          id: string
          mime_type: string | null
          size_bytes: number | null
          storage_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          client_id: string
          created_at?: string
          file_name: string
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          storage_path: string
          uploaded_by: string
        }
        Update: {
          categoria?: string
          client_id?: string
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_attachments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_contracts: {
        Row: {
          banco: string | null
          client_id: string
          created_at: string
          created_by: string
          data_inicio: string | null
          id: string
          numero_contrato: string | null
          origem: string
          parcelas_pagas: number | null
          parcelas_restantes: number | null
          portar: boolean
          prazo_total: number | null
          saldo_devedor: number | null
          valor_parcela: number | null
          valor_troco: number | null
        }
        ComputedFields: never
        Insert: {
          banco?: string | null
          client_id: string
          created_at?: string
          created_by: string
          data_inicio?: string | null
          id?: string
          numero_contrato?: string | null
          origem?: string
          parcelas_pagas?: number | null
          parcelas_restantes?: number | null
          portar?: boolean
          prazo_total?: number | null
          saldo_devedor?: number | null
          valor_parcela?: number | null
          valor_troco?: number | null
        }
        Update: {
          banco?: string | null
          client_id?: string
          created_at?: string
          created_by?: string
          data_inicio?: string | null
          id?: string
          numero_contrato?: string | null
          origem?: string
          parcelas_pagas?: number | null
          parcelas_restantes?: number | null
          portar?: boolean
          prazo_total?: number | null
          saldo_devedor?: number | null
          valor_parcela?: number | null
          valor_troco?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          agencia_recebimento: string | null
          banco_recebimento: string | null
          canal_pct: number | null
          compra_divida: number | null
          conta_recebimento: string | null
          cpf: string | null
          created_at: string
          data_nascimento: string | null
          email: string | null
          endereco: string | null
          estado_civil: string | null
          fator: number | null
          favorito: boolean
          id: string
          idade: number | null
          juros_divida: number | null
          juros_divida_pct: number | null
          loja_rps_pct: number | null
          margem_disponivel: number | null
          margem_rcc: number | null
          margem_rmc: number | null
          matricula: string | null
          nome: string
          nova_margem: number | null
          observacoes: string | null
          orgao: string | null
          orgao_nome: string | null
          origem: string | null
          owner_id: string
          paid_at: string | null
          proximo_contato: string | null
          rps_canal: number | null
          saldo_a: number | null
          stage: Database["public"]["Enums"]["pipeline_stage"]
          taxa_rps: number | null
          telefone: string | null
          tipo_contrato: string | null
          total_parcelas_compra: number | null
          updated_at: string
          urgente: boolean
          valor_bruto: number | null
          valor_loja: number | null
          valor_rps_total: number | null
        }
        ComputedFields: never
        Insert: {
          agencia_recebimento?: string | null
          banco_recebimento?: string | null
          canal_pct?: number | null
          compra_divida?: number | null
          conta_recebimento?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          estado_civil?: string | null
          fator?: number | null
          favorito?: boolean
          id?: string
          idade?: number | null
          juros_divida?: number | null
          juros_divida_pct?: number | null
          loja_rps_pct?: number | null
          margem_disponivel?: number | null
          margem_rcc?: number | null
          margem_rmc?: number | null
          matricula?: string | null
          nome: string
          nova_margem?: number | null
          observacoes?: string | null
          orgao?: string | null
          orgao_nome?: string | null
          origem?: string | null
          owner_id: string
          paid_at?: string | null
          proximo_contato?: string | null
          rps_canal?: never
          saldo_a?: number | null
          stage?: Database["public"]["Enums"]["pipeline_stage"]
          taxa_rps?: number | null
          telefone?: string | null
          tipo_contrato?: string | null
          total_parcelas_compra?: number | null
          updated_at?: string
          urgente?: boolean
          valor_bruto?: number | null
          valor_loja?: never
          valor_rps_total?: number | null
        }
        Update: {
          agencia_recebimento?: string | null
          banco_recebimento?: string | null
          canal_pct?: number | null
          compra_divida?: number | null
          conta_recebimento?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          estado_civil?: string | null
          fator?: number | null
          favorito?: boolean
          id?: string
          idade?: number | null
          juros_divida?: number | null
          juros_divida_pct?: number | null
          loja_rps_pct?: number | null
          margem_disponivel?: number | null
          margem_rcc?: number | null
          margem_rmc?: number | null
          matricula?: string | null
          nome?: string
          nova_margem?: number | null
          observacoes?: string | null
          orgao?: string | null
          orgao_nome?: string | null
          origem?: string | null
          owner_id?: string
          paid_at?: string | null
          proximo_contato?: string | null
          rps_canal?: never
          saldo_a?: number | null
          stage?: Database["public"]["Enums"]["pipeline_stage"]
          taxa_rps?: number | null
          telefone?: string | null
          tipo_contrato?: string | null
          total_parcelas_compra?: number | null
          updated_at?: string
          urgente?: boolean
          valor_bruto?: number | null
          valor_loja?: never
          valor_rps_total?: number | null
        }
        Relationships: []
      }
      commissions: {
        Row: {
          client_id: string
          created_at: string
          id: string
          paga: boolean
          percentual: number
          taxa_rps: number
          valor: number
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          paga?: boolean
          percentual?: number
          taxa_rps?: number
          valor?: number
          vendedor_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          paga?: boolean
          percentual?: number
          taxa_rps?: number
          valor?: number
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicados: {
        Row: {
          author_id: string
          conteudo: string
          created_at: string
          data_comunicado: string
          id: string
          prioridade: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          conteudo?: string
          created_at?: string
          data_comunicado?: string
          id?: string
          prioridade?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          conteudo?: string
          created_at?: string
          data_comunicado?: string
          id?: string
          prioridade?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          commission_rate: number
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          created_at?: string
          email?: string
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      proposal_events: {
        Row: {
          canal: string
          client_id: string | null
          created_at: string
          id: string
          owner_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          canal?: string
          client_id?: string | null
          created_at?: string
          id?: string
          owner_id: string
          tipo?: string
        }
        Update: {
          canal?: string
          client_id?: string | null
          created_at?: string
          id?: string
          owner_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      team_reference_access: {
        Row: {
          granted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_reference_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_manager_or_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "gerente" | "vendedor"
      pipeline_stage:
        | "novo"
        | "quente"
        | "frio"
        | "descartado"
        | "em_negociacao"
        | "digitado"
        | "aguardando_link"
        | "pago"
        | "remarketing"
        | "cliente_rejeitou"
        | "reprovado"
        | "enviar_proposta"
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
      app_role: ["admin", "gerente", "vendedor"],
      pipeline_stage: [
        "novo",
        "quente",
        "frio",
        "descartado",
        "em_negociacao",
        "digitado",
        "aguardando_link",
        "pago",
        "remarketing",
        "cliente_rejeitou",
        "reprovado",
        "enviar_proposta",
      ],
    },
  },
} as const
