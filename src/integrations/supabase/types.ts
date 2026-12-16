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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_alert_notifications: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          message: string
          percentage: number
          read: boolean
          token_limit: number
          tokens_used: number
        }
        ComputedFields: never
        Insert: {
          alert_type?: string
          created_at?: string
          id?: string
          message: string
          percentage?: number
          read?: boolean
          token_limit?: number
          tokens_used?: number
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          message?: string
          percentage?: number
          read?: boolean
          token_limit?: number
          tokens_used?: number
        }
        Relationships: []
      }
      ai_alert_settings: {
        Row: {
          alert_email: string
          alert_threshold_pct: number
          created_at: string
          daily_token_limit: number
          id: string
          is_active: boolean
          last_alert_sent_at: string | null
          monthly_token_limit: number
          name: string
          notify_in_app: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alert_email?: string
          alert_threshold_pct?: number
          created_at?: string
          daily_token_limit?: number
          id?: string
          is_active?: boolean
          last_alert_sent_at?: string | null
          monthly_token_limit?: number
          name?: string
          notify_in_app?: boolean
          updated_at?: string
        }
        Update: {
          alert_email?: string
          alert_threshold_pct?: number
          created_at?: string
          daily_token_limit?: number
          id?: string
          is_active?: boolean
          last_alert_sent_at?: string | null
          monthly_token_limit?: number
          name?: string
          notify_in_app?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      ai_providers: {
        Row: {
          api_key_encrypted: string
          base_url: string
          created_at: string
          id: string
          is_active: boolean
          models: string[]
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key_encrypted?: string
          base_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          models?: string[]
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          api_key_encrypted?: string
          base_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          models?: string[]
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          company_id: string | null
          completion_tokens: number
          cost_estimate: number
          created_at: string
          feature: string
          id: string
          model: string
          prompt_tokens: number
          provider: string
          total_tokens: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          completion_tokens?: number
          cost_estimate?: number
          created_at?: string
          feature?: string
          id?: string
          model?: string
          prompt_tokens?: number
          provider?: string
          total_tokens?: number
          user_id: string
        }
        Update: {
          company_id?: string | null
          completion_tokens?: number
          cost_estimate?: number
          created_at?: string
          feature?: string
          id?: string
          model?: string
          prompt_tokens?: number
          provider?: string
          total_tokens?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          class_group: string
          company_id: string
          created_at: string
          date: string
          id: string
          notes: string | null
          recorded_by: string
          status: string
          student_id: string
          subject_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_group?: string
          company_id: string
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          recorded_by: string
          status?: string
          student_id: string
          subject_id?: string | null
          updated_at?: string
        }
        Update: {
          class_group?: string
          company_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          recorded_by?: string
          status?: string
          student_id?: string
          subject_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversation_participants: {
        Row: {
          conversation_id: string
          id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          created_at: string
          group_name: string | null
          id: string
          is_group: boolean
          last_message_at: string | null
          last_message_text: string | null
          participant_1: string
          participant_2: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_name?: string | null
          id?: string
          is_group?: boolean
          last_message_at?: string | null
          last_message_text?: string | null
          participant_1: string
          participant_2: string
        }
        Update: {
          created_at?: string
          group_name?: string | null
          id?: string
          is_group?: boolean
          last_message_at?: string | null
          last_message_text?: string | null
          participant_1?: string
          participant_2?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          conversation_id: string
          created_at: string
          deleted: boolean
          forwarded_from_name: string | null
          id: string
          is_edited: boolean
          is_forwarded: boolean
          read: boolean
          sender: string
          text: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          conversation_id: string
          created_at?: string
          deleted?: boolean
          forwarded_from_name?: string | null
          id?: string
          is_edited?: boolean
          is_forwarded?: boolean
          read?: boolean
          sender: string
          text?: string | null
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          conversation_id?: string
          created_at?: string
          deleted?: boolean
          forwarded_from_name?: string | null
          id?: string
          is_edited?: boolean
          is_forwarded?: boolean
          read?: boolean
          sender?: string
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      class_groups: {
        Row: {
          company_id: string
          created_at: string
          grade: string | null
          id: string
          name: string
          segment: string | null
          shift: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          grade?: string | null
          id?: string
          name: string
          segment?: string | null
          shift?: string | null
          year?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          grade?: string | null
          id?: string
          name?: string
          segment?: string | null
          shift?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "class_groups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          active: boolean
          billing_blocked: boolean
          created_at: string
          id: string
          max_users: number
          name: string
          plan: string
          slug: string
          trial_ends_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_blocked?: boolean
          created_at?: string
          id?: string
          max_users?: number
          name: string
          plan?: string
          slug: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_blocked?: boolean
          created_at?: string
          id?: string
          max_users?: number
          name?: string
          plan?: string
          slug?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      demands: {
        Row: {
          application_date: string | null
          class_groups: string[]
          company_id: string
          content: string
          coordinator_id: string
          created_at: string
          deadline: string
          exam_type: string
          id: string
          name: string
          notes: string | null
          print_settings: NonNullable<Json>
          status: string
          subject_id: string
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_date?: string | null
          class_groups?: string[]
          company_id: string
          content?: string
          coordinator_id: string
          created_at?: string
          deadline: string
          exam_type?: string
          id?: string
          name?: string
          notes?: string | null
          print_settings?: NonNullable<Json>
          status?: string
          subject_id: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          application_date?: string | null
          class_groups?: string[]
          company_id?: string
          content?: string
          coordinator_id?: string
          created_at?: string
          deadline?: string
          exam_type?: string
          id?: string
          name?: string
          notes?: string | null
          print_settings?: NonNullable<Json>
          status?: string
          subject_id?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demands_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          company_id: string
          content: string
          created_at: string
          created_by: string
          document_id: string
          document_type: string
          id: string
          label: string
          title: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          content?: string
          created_at?: string
          created_by: string
          document_id: string
          document_type: string
          id?: string
          label?: string
          title?: string
          version_number: number
        }
        Update: {
          company_id?: string
          content?: string
          created_at?: string
          created_by?: string
          document_id?: string
          document_type?: string
          id?: string
          label?: string
          title?: string
          version_number?: number
        }
        Relationships: []
      }
      exam_comments: {
        Row: {
          author: string
          created_at: string
          demand_id: string
          id: string
          resolved: boolean
          text: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          demand_id: string
          id?: string
          resolved?: boolean
          text: string
        }
        Update: {
          author?: string
          created_at?: string
          demand_id?: string
          id?: string
          resolved?: boolean
          text?: string
        }
        Relationships: []
      }
      grades: {
        Row: {
          bimester: string
          class_group: string
          company_id: string
          created_at: string
          evaluation_name: string
          grade_type: string
          id: string
          max_score: number
          notes: string | null
          recorded_by: string
          score: number
          simulado_result_id: string | null
          student_id: string
          subject_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bimester?: string
          class_group?: string
          company_id: string
          created_at?: string
          evaluation_name?: string
          grade_type?: string
          id?: string
          max_score?: number
          notes?: string | null
          recorded_by: string
          score?: number
          simulado_result_id?: string | null
          student_id: string
          subject_id?: string | null
          updated_at?: string
        }
        Update: {
          bimester?: string
          class_group?: string
          company_id?: string
          created_at?: string
          evaluation_name?: string
          grade_type?: string
          id?: string
          max_score?: number
          notes?: string | null
          recorded_by?: string
          score?: number
          simulado_result_id?: string | null
          student_id?: string
          subject_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_simulado_result_id_fkey"
            columns: ["simulado_result_id"]
            isOneToOne: false
            referencedRelation: "simulado_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          due_date: string
          id: string
          installment_number: number | null
          is_recurring: boolean
          notes: string | null
          paid_date: string | null
          payment_method_id: string | null
          recurring_group_id: string | null
          reference_month: string
          status: string
          total_installments: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          installment_number?: number | null
          is_recurring?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method_id?: string | null
          recurring_group_id?: string | null
          reference_month?: string
          status?: string
          total_installments?: number | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          installment_number?: number | null
          is_recurring?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method_id?: string | null
          recurring_group_id?: string | null
          reference_month?: string
          status?: string
          total_installments?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      page_settings: {
        Row: {
          created_at: string
          id: string
          scope_id: string
          settings: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          scope_id?: string
          settings?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          scope_id?: string
          settings?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          active: boolean
          created_at: string
          details: NonNullable<Json>
          id: string
          name: string
          type: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          name: string
          type?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          name?: string
          type?: string
        }
        Relationships: []
      }
      professor_templates: {
        Row: {
          category: string
          content: string
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company_id: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          company_id?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          company_id?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          author_id: string
          author_name: string
          bimester: string
          class_group: string
          company_id: string
          content: string
          created_at: string
          difficulty: string
          grade: string
          id: string
          subject_id: string | null
          subject_name: string
          tags: string[]
          topic: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          bimester?: string
          class_group?: string
          company_id: string
          content?: string
          created_at?: string
          difficulty?: string
          grade?: string
          id?: string
          subject_id?: string | null
          subject_name?: string
          tags?: string[]
          topic?: string
          type?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          bimester?: string
          class_group?: string
          company_id?: string
          content?: string
          created_at?: string
          difficulty?: string
          grade?: string
          id?: string
          subject_id?: string | null
          subject_name?: string
          tags?: string[]
          topic?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      segments: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "segments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      simulado_results: {
        Row: {
          answers: NonNullable<Json>
          correct_count: number
          created_at: string
          id: string
          score: number
          simulado_id: string
          student_id: string
          total_questions: number
          updated_at: string
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          correct_count?: number
          created_at?: string
          id?: string
          score?: number
          simulado_id: string
          student_id: string
          total_questions?: number
          updated_at?: string
          wrong_count?: number
        }
        Update: {
          answers?: NonNullable<Json>
          correct_count?: number
          created_at?: string
          id?: string
          score?: number
          simulado_id?: string
          student_id?: string
          total_questions?: number
          updated_at?: string
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "simulado_results_simulado_id_fkey"
            columns: ["simulado_id"]
            isOneToOne: false
            referencedRelation: "simulados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulado_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      simulado_subjects: {
        Row: {
          answer_key: string | null
          content: string | null
          created_at: string
          id: string
          question_count: number
          revision_notes: string | null
          simulado_id: string
          sort_order: number
          status: string
          subject_name: string
          teacher_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_key?: string | null
          content?: string | null
          created_at?: string
          id?: string
          question_count?: number
          revision_notes?: string | null
          simulado_id: string
          sort_order?: number
          status?: string
          subject_name: string
          teacher_id?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          answer_key?: string | null
          content?: string | null
          created_at?: string
          id?: string
          question_count?: number
          revision_notes?: string | null
          simulado_id?: string
          sort_order?: number
          status?: string
          subject_name?: string
          teacher_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulado_subjects_simulado_id_fkey"
            columns: ["simulado_id"]
            isOneToOne: false
            referencedRelation: "simulados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulado_subjects_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      simulados: {
        Row: {
          announcement: string | null
          application_date: string | null
          class_groups: string[]
          company_id: string
          coordinator_id: string
          created_at: string
          deadline: string | null
          format: NonNullable<Json>
          id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          announcement?: string | null
          application_date?: string | null
          class_groups?: string[]
          company_id: string
          coordinator_id: string
          created_at?: string
          deadline?: string | null
          format?: NonNullable<Json>
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          announcement?: string | null
          application_date?: string | null
          class_groups?: string[]
          company_id?: string
          coordinator_id?: string
          created_at?: string
          deadline?: string | null
          format?: NonNullable<Json>
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulados_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_exams: {
        Row: {
          company_id: string
          config: Json | null
          content: string
          created_at: string
          id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          config?: Json | null
          content?: string
          created_at?: string
          id?: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          config?: Json | null
          content?: string
          created_at?: string
          id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "standalone_exams_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      student_diagnostics: {
        Row: {
          company_id: string
          coordinator_notes: string | null
          created_at: string
          diagnostic_data: NonNullable<Json>
          generated_by: string
          id: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          coordinator_notes?: string | null
          created_at?: string
          diagnostic_data?: NonNullable<Json>
          generated_by: string
          id?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          coordinator_notes?: string | null
          created_at?: string
          diagnostic_data?: NonNullable<Json>
          generated_by?: string
          id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_diagnostics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_diagnostics_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_feedback: {
        Row: {
          author_id: string
          author_name: string
          bimester: string
          category: string
          company_id: string
          content: string
          created_at: string
          feedback_type: string
          id: string
          rating: number | null
          student_id: string
          subject_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          bimester?: string
          category?: string
          company_id: string
          content?: string
          created_at?: string
          feedback_type?: string
          id?: string
          rating?: number | null
          student_id: string
          subject_id?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          bimester?: string
          category?: string
          company_id?: string
          content?: string
          created_at?: string
          feedback_type?: string
          id?: string
          rating?: number | null
          student_id?: string
          subject_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_feedback_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_feedback_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_feedback_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          class_group: string
          company_id: string
          created_at: string
          email: string | null
          id: string
          name: string
          roll_number: string
        }
        ComputedFields: never
        Insert: {
          class_group?: string
          company_id: string
          created_at?: string
          email?: string | null
          id?: string
          name: string
          roll_number?: string
        }
        Update: {
          class_group?: string
          company_id?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          roll_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          area: string | null
          code: string
          company_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          code?: string
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          area?: string | null
          code?: string
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          class_groups: string[] | null
          company_id: string
          cpf: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          subjects: string[] | null
        }
        ComputedFields: never
        Insert: {
          class_groups?: string[] | null
          company_id: string
          cpf?: string
          created_at?: string
          email?: string
          id?: string
          name: string
          phone?: string | null
          subjects?: string[] | null
        }
        Update: {
          class_groups?: string[] | null
          company_id?: string
          cpf?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          subjects?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "teachers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      template_documents: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          file_path: string
          file_size: number | null
          file_url: string
          grade: string | null
          id: string
          name: string
          segment: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_path: string
          file_size?: number | null
          file_url: string
          grade?: string | null
          id?: string
          name: string
          segment?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_path?: string
          file_size?: number | null
          file_url?: string
          grade?: string | null
          id?: string
          name?: string
          segment?: string | null
        }
        Relationships: []
      }
      template_headers: {
        Row: {
          created_at: string
          file_path: string
          file_url: string
          grade: string | null
          id: string
          name: string
          segment: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_path: string
          file_url: string
          grade?: string | null
          id?: string
          name: string
          segment?: string | null
        }
        Update: {
          created_at?: string
          file_path?: string
          file_url?: string
          grade?: string | null
          id?: string
          name?: string
          segment?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      basic_sanitize_html: { Args: { html: string }; Returns: string }
      check_and_block_overdue_companies: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_my_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_chat_member: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      is_chat_participant: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      is_company_blocked: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "super_admin" | "coordinator" | "professor" | "admin"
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
      app_role: ["super_admin", "coordinator", "professor", "admin"],
    },
  },
} as const
