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
      ad_copy_feedback: {
        Row: {
          body_snippet: string | null
          context_summary: Json
          created_at: string
          creativity: number | null
          format: string
          headline_snippet: string | null
          id: string
          model: string | null
          organization_id: string
          payload_json: Json
          rating: string
          reason: string | null
          score: number | null
          tags: string[]
          temperature: number | null
          user_id: string
          variant_local_id: string
        }
        Insert: {
          body_snippet?: string | null
          context_summary?: Json
          created_at?: string
          creativity?: number | null
          format: string
          headline_snippet?: string | null
          id?: string
          model?: string | null
          organization_id: string
          payload_json?: Json
          rating: string
          reason?: string | null
          score?: number | null
          tags?: string[]
          temperature?: number | null
          user_id: string
          variant_local_id: string
        }
        Update: {
          body_snippet?: string | null
          context_summary?: Json
          created_at?: string
          creativity?: number | null
          format?: string
          headline_snippet?: string | null
          id?: string
          model?: string | null
          organization_id?: string
          payload_json?: Json
          rating?: string
          reason?: string | null
          score?: number | null
          tags?: string[]
          temperature?: number | null
          user_id?: string
          variant_local_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_copy_feedback_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_copy_requests: {
        Row: {
          channel: string | null
          created_at: string
          created_by: string
          id: string
          organization_id: string
          product_details: string
          remediation_plan_id: string | null
          status: string | null
          territory_id: string
          updated_at: string
        }
        Insert: {
          channel?: string | null
          created_at?: string
          created_by: string
          id?: string
          organization_id: string
          product_details: string
          remediation_plan_id?: string | null
          status?: string | null
          territory_id: string
          updated_at?: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          created_by?: string
          id?: string
          organization_id?: string
          product_details?: string
          remediation_plan_id?: string | null
          status?: string | null
          territory_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_copy_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_copy_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_copy_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_copy_requests_remediation_plan_id_fkey"
            columns: ["remediation_plan_id"]
            isOneToOne: false
            referencedRelation: "remediation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_copy_requests_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_copy_variants: {
        Row: {
          analysis_json: Json
          body: string
          created_at: string
          headline: string
          id: string
          request_id: string
          score: number
        }
        Insert: {
          analysis_json?: Json
          body: string
          created_at?: string
          headline: string
          id?: string
          request_id: string
          score: number
        }
        Update: {
          analysis_json?: Json
          body?: string
          created_at?: string
          headline?: string
          id?: string
          request_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_copy_variants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "ad_copy_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_variant_versions: {
        Row: {
          ad_format: string | null
          analysis: string | null
          checks_json: Json
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          organization_id: string
          payload_json: Json
          request_id: string | null
          restored_from_version_id: string | null
          review_item_id: string | null
          score: number | null
          source: string
          variant_key: string
          version_number: number
        }
        Insert: {
          ad_format?: string | null
          analysis?: string | null
          checks_json?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          organization_id: string
          payload_json?: Json
          request_id?: string | null
          restored_from_version_id?: string | null
          review_item_id?: string | null
          score?: number | null
          source: string
          variant_key: string
          version_number: number
        }
        Update: {
          ad_format?: string | null
          analysis?: string | null
          checks_json?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          organization_id?: string
          payload_json?: Json
          request_id?: string | null
          restored_from_version_id?: string | null
          review_item_id?: string | null
          score?: number | null
          source?: string
          variant_key?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_variant_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_variant_versions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "ad_copy_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_variant_versions_restored_from_version_id_fkey"
            columns: ["restored_from_version_id"]
            isOneToOne: false
            referencedRelation: "ad_variant_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_variant_versions_review_item_id_fkey"
            columns: ["review_item_id"]
            isOneToOne: false
            referencedRelation: "review_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata_json: Json | null
          organization_id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata_json?: Json | null
          organization_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata_json?: Json | null
          organization_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_assets: {
        Row: {
          brand_profile_id: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          label: string | null
          mime_type: string | null
          organization_id: string
          size_bytes: number | null
          storage_path: string
        }
        Insert: {
          brand_profile_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          label?: string | null
          mime_type?: string | null
          organization_id: string
          size_bytes?: number | null
          storage_path: string
        }
        Update: {
          brand_profile_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          label?: string | null
          mime_type?: string | null
          organization_id?: string
          size_bytes?: number | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_assets_brand_profile_id_fkey"
            columns: ["brand_profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_profiles: {
        Row: {
          apply_to_ad_generator: boolean
          audience: string | null
          brand_name: string | null
          created_at: string
          created_by: string | null
          id: string
          last_synced_at: string | null
          mission: string | null
          organization_id: string
          positioning: string | null
          rules: Json
          source: string
          source_url: string | null
          tagline: string | null
          updated_at: string
          visual: Json
          voice: Json
        }
        Insert: {
          apply_to_ad_generator?: boolean
          audience?: string | null
          brand_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_synced_at?: string | null
          mission?: string | null
          organization_id: string
          positioning?: string | null
          rules?: Json
          source?: string
          source_url?: string | null
          tagline?: string | null
          updated_at?: string
          visual?: Json
          voice?: Json
        }
        Update: {
          apply_to_ad_generator?: boolean
          audience?: string | null
          brand_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_synced_at?: string | null
          mission?: string | null
          organization_id?: string
          positioning?: string | null
          rules?: Json
          source?: string
          source_url?: string | null
          tagline?: string | null
          updated_at?: string
          visual?: Json
          voice?: Json
        }
        Relationships: [
          {
            foreignKeyName: "brand_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_samples: {
        Row: {
          brand_profile_id: string | null
          channel: string | null
          content: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          organization_id: string
          source: string
          source_review_item_id: string | null
        }
        Insert: {
          brand_profile_id?: string | null
          channel?: string | null
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          organization_id: string
          source?: string
          source_review_item_id?: string | null
        }
        Update: {
          brand_profile_id?: string | null
          channel?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          organization_id?: string
          source?: string
          source_review_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brand_samples_brand_profile_id_fkey"
            columns: ["brand_profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_samples_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_chat_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          ip_hash: string | null
          metadata: Json
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          ip_hash?: string | null
          metadata?: Json
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json
        }
        Relationships: []
      }
      demo_chat_rate_limit: {
        Row: {
          client_hash: string | null
          created_at: string
          id: string
          ip_hash: string
        }
        Insert: {
          client_hash?: string | null
          created_at?: string
          id?: string
          ip_hash: string
        }
        Update: {
          client_hash?: string | null
          created_at?: string
          id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      enterprise_inquiries: {
        Row: {
          company: string
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          organization_id: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          company: string
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          organization_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          company?: string
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          organization_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enterprise_inquiries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enterprise_inquiries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enterprise_inquiries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fetch_fallback_rules: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          min_content_length: number
          min_link_count: number
          min_semantic_density: number
          min_word_count: number
          organization_id: string
          source_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          min_content_length?: number
          min_link_count?: number
          min_semantic_density?: number
          min_word_count?: number
          organization_id: string
          source_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          min_content_length?: number
          min_link_count?: number
          min_semantic_density?: number
          min_word_count?: number
          organization_id?: string
          source_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fetch_fallback_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_doc_embeddings: {
        Row: {
          chunk_index: number
          chunk_text: string
          created_at: string
          embedding: string
          id: string
          kb_doc_id: string
          model_version: string
          organization_id: string
        }
        Insert: {
          chunk_index?: number
          chunk_text: string
          created_at?: string
          embedding: string
          id?: string
          kb_doc_id: string
          model_version?: string
          organization_id: string
        }
        Update: {
          chunk_index?: number
          chunk_text?: string
          created_at?: string
          embedding?: string
          id?: string
          kb_doc_id?: string
          model_version?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_doc_embeddings_kb_doc_id_fkey"
            columns: ["kb_doc_id"]
            isOneToOne: false
            referencedRelation: "knowledge_base_docs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_doc_embeddings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_source_links: {
        Row: {
          created_at: string
          id: string
          kb_doc_id: string
          organization_id: string
          source_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kb_doc_id: string
          organization_id: string
          source_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kb_doc_id?: string
          organization_id?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_source_links_kb_doc_id_fkey"
            columns: ["kb_doc_id"]
            isOneToOne: false
            referencedRelation: "knowledge_base_docs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_source_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_source_links_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reg_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_base_docs: {
        Row: {
          attachment_path: string | null
          channel: string | null
          content_text: string
          created_at: string
          created_by: string | null
          effective_date: string | null
          id: string
          is_active: boolean
          organization_id: string
          product_type: string | null
          territory_id: string | null
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          attachment_path?: string | null
          channel?: string | null
          content_text: string
          created_at?: string
          created_by?: string | null
          effective_date?: string | null
          id?: string
          is_active?: boolean
          organization_id: string
          product_type?: string | null
          territory_id?: string | null
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          attachment_path?: string | null
          channel?: string | null
          content_text?: string
          created_at?: string
          created_by?: string | null
          effective_date?: string | null
          id?: string
          is_active?: boolean
          organization_id?: string
          product_type?: string | null
          territory_id?: string | null
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_base_docs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_base_docs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_base_docs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_base_docs_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          message: string
          organization_id: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          message: string
          organization_id: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          message?: string
          organization_id?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          role: Database["public"]["Enums"]["complai_role"]
          status: string
          token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          role?: Database["public"]["Enums"]["complai_role"]
          status?: string
          token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["complai_role"]
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          organization_id: string
          role: Database["public"]["Enums"]["complai_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          role?: Database["public"]["Enums"]["complai_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          role?: Database["public"]["Enums"]["complai_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_settings: {
        Row: {
          created_at: string | null
          email_notifications: boolean | null
          id: string
          organization_id: string
          regulatory_updates: boolean | null
          require_2fa: boolean | null
          review_alerts: boolean | null
          session_timeout: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email_notifications?: boolean | null
          id?: string
          organization_id: string
          regulatory_updates?: boolean | null
          require_2fa?: boolean | null
          review_alerts?: boolean | null
          session_timeout?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email_notifications?: boolean | null
          id?: string
          organization_id?: string
          regulatory_updates?: boolean | null
          require_2fa?: boolean | null
          review_alerts?: boolean | null
          session_timeout?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_territories: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          organization_id: string
          risk_score: number | null
          territory_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id: string
          risk_score?: number | null
          territory_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string
          risk_score?: number | null
          territory_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_territories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_territories_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          organization_type:
            | Database["public"]["Enums"]["organization_type"]
            | null
          slug: string
          timezone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          organization_type?:
            | Database["public"]["Enums"]["organization_type"]
            | null
          slug: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          organization_type?:
            | Database["public"]["Enums"]["organization_type"]
            | null
          slug?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          ai_generations_per_month: number
          audit_retention_days: number
          created_at: string
          formats_enabled: string[]
          id: string
          monitored_pages_per_month: number
          monitoring_cadence: string
          name: string
          price_monthly: number
          regulatory_sources_max: number | null
          slug: string
          territories_max: number | null
          users_max: number | null
        }
        Insert: {
          ai_generations_per_month?: number
          audit_retention_days?: number
          created_at?: string
          formats_enabled?: string[]
          id?: string
          monitored_pages_per_month?: number
          monitoring_cadence?: string
          name: string
          price_monthly: number
          regulatory_sources_max?: number | null
          slug: string
          territories_max?: number | null
          users_max?: number | null
        }
        Update: {
          ai_generations_per_month?: number
          audit_retention_days?: number
          created_at?: string
          formats_enabled?: string[]
          id?: string
          monitored_pages_per_month?: number
          monitoring_cadence?: string
          name?: string
          price_monthly?: number
          regulatory_sources_max?: number | null
          slug?: string
          territories_max?: number | null
          users_max?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          consent_given_at: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          consent_given_at?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          consent_given_at?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reg_fetch_runs: {
        Row: {
          checksum: string | null
          created_at: string
          error_message: string | null
          extracted_text: string | null
          fetch_method: string | null
          fetched_at: string
          id: string
          raw_path: string | null
          source_id: string
          status: string
        }
        Insert: {
          checksum?: string | null
          created_at?: string
          error_message?: string | null
          extracted_text?: string | null
          fetch_method?: string | null
          fetched_at?: string
          id?: string
          raw_path?: string | null
          source_id: string
          status?: string
        }
        Update: {
          checksum?: string | null
          created_at?: string
          error_message?: string | null
          extracted_text?: string | null
          fetch_method?: string | null
          fetched_at?: string
          id?: string
          raw_path?: string | null
          source_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reg_fetch_runs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reg_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      reg_source_health_checks: {
        Row: {
          checked_at: string
          created_at: string
          error_message: string | null
          id: string
          response_time: number | null
          source_id: string
          status: string
          status_code: number | null
        }
        Insert: {
          checked_at?: string
          created_at?: string
          error_message?: string | null
          id?: string
          response_time?: number | null
          source_id: string
          status: string
          status_code?: number | null
        }
        Update: {
          checked_at?: string
          created_at?: string
          error_message?: string | null
          id?: string
          response_time?: number | null
          source_id?: string
          status?: string
          status_code?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reg_source_health_checks_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reg_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      reg_sources: {
        Row: {
          auth_required: boolean
          auto_discovered: boolean | null
          consecutive_failures: number
          created_at: string
          discovered_at: string | null
          enabled: boolean
          fetch_type: string | null
          frequency: string | null
          id: string
          is_flagged: boolean
          last_checked_at: string | null
          last_health_check_at: string | null
          name: string
          organization_id: string
          parent_source_id: string | null
          territory_id: string
          updated_at: string
          url: string
        }
        Insert: {
          auth_required?: boolean
          auto_discovered?: boolean | null
          consecutive_failures?: number
          created_at?: string
          discovered_at?: string | null
          enabled?: boolean
          fetch_type?: string | null
          frequency?: string | null
          id?: string
          is_flagged?: boolean
          last_checked_at?: string | null
          last_health_check_at?: string | null
          name: string
          organization_id: string
          parent_source_id?: string | null
          territory_id: string
          updated_at?: string
          url: string
        }
        Update: {
          auth_required?: boolean
          auto_discovered?: boolean | null
          consecutive_failures?: number
          created_at?: string
          discovered_at?: string | null
          enabled?: boolean
          fetch_type?: string | null
          frequency?: string | null
          id?: string
          is_flagged?: boolean
          last_checked_at?: string | null
          last_health_check_at?: string | null
          name?: string
          organization_id?: string
          parent_source_id?: string | null
          territory_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "reg_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reg_sources_parent_source_id_fkey"
            columns: ["parent_source_id"]
            isOneToOne: false
            referencedRelation: "reg_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reg_sources_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      reg_updates: {
        Row: {
          created_at: string
          detected_at: string
          evidence_path: string | null
          fetch_run_id: string | null
          id: string
          new_text: string | null
          organization_id: string
          previous_text: string | null
          source_id: string
          summary_json: Json
        }
        Insert: {
          created_at?: string
          detected_at?: string
          evidence_path?: string | null
          fetch_run_id?: string | null
          id?: string
          new_text?: string | null
          organization_id: string
          previous_text?: string | null
          source_id: string
          summary_json?: Json
        }
        Update: {
          created_at?: string
          detected_at?: string
          evidence_path?: string | null
          fetch_run_id?: string | null
          id?: string
          new_text?: string | null
          organization_id?: string
          previous_text?: string | null
          source_id?: string
          summary_json?: Json
        }
        Relationships: [
          {
            foreignKeyName: "reg_updates_fetch_run_id_fkey"
            columns: ["fetch_run_id"]
            isOneToOne: false
            referencedRelation: "reg_fetch_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reg_updates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reg_updates_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reg_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      regulatory_chat_conversations: {
        Row: {
          created_at: string
          hidden_at: string | null
          id: string
          organization_id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hidden_at?: string | null
          id?: string
          organization_id: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hidden_at?: string | null
          id?: string
          organization_id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      regulatory_chat_messages: {
        Row: {
          citations: Json
          content: string
          conversation_id: string
          created_at: string
          id: string
          promoted_to_kb_id: string | null
          rated_at: string | null
          rated_by: string | null
          rating: string | null
          role: string
        }
        Insert: {
          citations?: Json
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          promoted_to_kb_id?: string | null
          rated_at?: string | null
          rated_by?: string | null
          rating?: string | null
          role: string
        }
        Update: {
          citations?: Json
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          promoted_to_kb_id?: string | null
          rated_at?: string | null
          rated_by?: string | null
          rating?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "regulatory_chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "regulatory_chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      regulatory_insights: {
        Row: {
          answer: string
          citations: Json
          created_at: string
          created_by: string | null
          downvotes: number
          id: string
          is_active: boolean
          organization_id: string
          promoted_to_kb_id: string | null
          question: string
          source_conversation_id: string | null
          source_message_id: string | null
          updated_at: string
          upvotes: number
        }
        Insert: {
          answer: string
          citations?: Json
          created_at?: string
          created_by?: string | null
          downvotes?: number
          id?: string
          is_active?: boolean
          organization_id: string
          promoted_to_kb_id?: string | null
          question: string
          source_conversation_id?: string | null
          source_message_id?: string | null
          updated_at?: string
          upvotes?: number
        }
        Update: {
          answer?: string
          citations?: Json
          created_at?: string
          created_by?: string | null
          downvotes?: number
          id?: string
          is_active?: boolean
          organization_id?: string
          promoted_to_kb_id?: string | null
          question?: string
          source_conversation_id?: string | null
          source_message_id?: string | null
          updated_at?: string
          upvotes?: number
        }
        Relationships: []
      }
      remediation_items: {
        Row: {
          ai_confidence: number | null
          assignee_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          impact_reason: string | null
          organization_id: string
          plan_id: string
          proposed_revision: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          suggested_action: string | null
          updated_at: string
        }
        Insert: {
          ai_confidence?: number | null
          assignee_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          impact_reason?: string | null
          organization_id: string
          plan_id: string
          proposed_revision?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          suggested_action?: string | null
          updated_at?: string
        }
        Update: {
          ai_confidence?: number | null
          assignee_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          impact_reason?: string | null
          organization_id?: string
          plan_id?: string
          proposed_revision?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          suggested_action?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "remediation_items_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "remediation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      remediation_plans: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          organization_id: string
          reg_update_id: string
          severity: string
          status: string
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          organization_id: string
          reg_update_id: string
          severity?: string
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          organization_id?: string
          reg_update_id?: string
          severity?: string
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "remediation_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_plans_reg_update_id_fkey"
            columns: ["reg_update_id"]
            isOneToOne: true
            referencedRelation: "reg_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      remediation_training_links: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          plan_id: string
          quiz_share_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          plan_id: string
          quiz_share_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          plan_id?: string
          quiz_share_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "remediation_training_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_training_links_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "remediation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_training_links_quiz_share_id_fkey"
            columns: ["quiz_share_id"]
            isOneToOne: false
            referencedRelation: "training_quiz_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      review_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          review_item_id: string
          user_id: string
        }
        Insert: {
          comment: string
          created_at?: string
          id?: string
          review_item_id: string
          user_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          review_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_comments_review_item_id_fkey"
            columns: ["review_item_id"]
            isOneToOne: false
            referencedRelation: "review_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_queue: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          payload_json: Json
          remediation_plan_id: string | null
          risk_level: string | null
          status: string
          territory_id: string | null
          type: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          payload_json?: Json
          remediation_plan_id?: string | null
          risk_level?: string | null
          status?: string
          territory_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          payload_json?: Json
          remediation_plan_id?: string | null
          risk_level?: string | null
          status?: string
          territory_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_queue_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_remediation_plan_id_fkey"
            columns: ["remediation_plan_id"]
            isOneToOne: false
            referencedRelation: "remediation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_price_discrepancies: {
        Row: {
          actual_amount_cents: number | null
          created_at: string
          currency: string | null
          expected_amount_cents: number | null
          id: string
          interval: string | null
          notes: string | null
          organization_id: string | null
          plan: string | null
          price_id: string | null
          stripe_customer_id: string | null
          stripe_event_id: string | null
          stripe_event_type: string | null
          stripe_invoice_id: string | null
          stripe_session_id: string | null
          stripe_subscription_id: string | null
        }
        Insert: {
          actual_amount_cents?: number | null
          created_at?: string
          currency?: string | null
          expected_amount_cents?: number | null
          id?: string
          interval?: string | null
          notes?: string | null
          organization_id?: string | null
          plan?: string | null
          price_id?: string | null
          stripe_customer_id?: string | null
          stripe_event_id?: string | null
          stripe_event_type?: string | null
          stripe_invoice_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Update: {
          actual_amount_cents?: number | null
          created_at?: string
          currency?: string | null
          expected_amount_cents?: number | null
          id?: string
          interval?: string | null
          notes?: string | null
          organization_id?: string | null
          plan?: string | null
          price_id?: string | null
          stripe_customer_id?: string | null
          stripe_event_id?: string | null
          stripe_event_type?: string | null
          stripe_invoice_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stripe_price_discrepancies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          ai_generations_per_month: number | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          max_seats: number | null
          max_territories: number | null
          monitored_pages_per_month: number | null
          organization_id: string
          plan: string | null
          plan_slug: string | null
          reg_sources_limit: number | null
          status: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          ai_generations_per_month?: number | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          max_seats?: number | null
          max_territories?: number | null
          monitored_pages_per_month?: number | null
          organization_id: string
          plan?: string | null
          plan_slug?: string | null
          reg_sources_limit?: number | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          ai_generations_per_month?: number | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          max_seats?: number | null
          max_territories?: number | null
          monitored_pages_per_month?: number | null
          organization_id?: string
          plan?: string | null
          plan_slug?: string | null
          reg_sources_limit?: number | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_slug_fkey"
            columns: ["plan_slug"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["slug"]
          },
        ]
      }
      super_admins: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      task_tags: {
        Row: {
          created_at: string
          id: string
          tag_name: string
          task_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          tag_name: string
          task_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tag_name?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_tags_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          organization_id: string
          position: number
          priority: Database["public"]["Enums"]["task_priority"]
          status: Database["public"]["Enums"]["task_status"]
          team_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          organization_id: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          status?: Database["public"]["Enums"]["task_status"]
          team_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          organization_id?: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          status?: Database["public"]["Enums"]["task_status"]
          team_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_memberships: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["team_role"]
          team_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["team_role"]
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["team_role"]
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_memberships_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      territories: {
        Row: {
          code: string
          created_at: string
          enabled: boolean
          id: string
          name: string
          risk_level: string | null
        }
        Insert: {
          code: string
          created_at?: string
          enabled?: boolean
          id?: string
          name: string
          risk_level?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          enabled?: boolean
          id?: string
          name?: string
          risk_level?: string | null
        }
        Relationships: []
      }
      topup_grants: {
        Row: {
          amount: number
          created_at: string
          id: string
          month: string
          organization_id: string
          stripe_payment_intent_id: string
          topup_product_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          month: string
          organization_id: string
          stripe_payment_intent_id: string
          topup_product_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          month?: string
          organization_id?: string
          stripe_payment_intent_id?: string
          topup_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topup_grants_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topup_grants_topup_product_id_fkey"
            columns: ["topup_product_id"]
            isOneToOne: false
            referencedRelation: "topup_products"
            referencedColumns: ["id"]
          },
        ]
      }
      topup_products: {
        Row: {
          active: boolean
          amount: number
          created_at: string
          id: string
          name: string
          stripe_price_id: string
          type: string
        }
        Insert: {
          active?: boolean
          amount: number
          created_at?: string
          id: string
          name: string
          stripe_price_id?: string
          type: string
        }
        Update: {
          active?: boolean
          amount?: number
          created_at?: string
          id?: string
          name?: string
          stripe_price_id?: string
          type?: string
        }
        Relationships: []
      }
      training_quiz_results: {
        Row: {
          categories: string[]
          completed_at: string
          created_at: string
          id: string
          organization_id: string
          percentage: number | null
          quiz_description: string | null
          quiz_title: string
          score: number
          total_questions: number
          user_id: string | null
        }
        Insert: {
          categories: string[]
          completed_at?: string
          created_at?: string
          id?: string
          organization_id: string
          percentage?: number | null
          quiz_description?: string | null
          quiz_title: string
          score: number
          total_questions: number
          user_id?: string | null
        }
        Update: {
          categories?: string[]
          completed_at?: string
          created_at?: string
          id?: string
          organization_id?: string
          percentage?: number | null
          quiz_description?: string | null
          quiz_title?: string
          score?: number
          total_questions?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_quiz_results_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_quiz_shares: {
        Row: {
          categories: string[]
          completed_at: string | null
          created_at: string
          id: string
          message: string | null
          organization_id: string
          quiz_result_id: string | null
          result_percentage: number | null
          result_score: number | null
          shared_at: string
          shared_by: string
          shared_with: string
          status: string
        }
        Insert: {
          categories: string[]
          completed_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          organization_id: string
          quiz_result_id?: string | null
          result_percentage?: number | null
          result_score?: number | null
          shared_at?: string
          shared_by: string
          shared_with: string
          status?: string
        }
        Update: {
          categories?: string[]
          completed_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          organization_id?: string
          quiz_result_id?: string | null
          result_percentage?: number | null
          result_score?: number | null
          shared_at?: string
          shared_by?: string
          shared_with?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_quiz_shares_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_shares_quiz_result_id_fkey"
            columns: ["quiz_result_id"]
            isOneToOne: false
            referencedRelation: "training_quiz_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_shares_shared_by_fkey"
            columns: ["shared_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_shares_shared_by_fkey"
            columns: ["shared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_shares_shared_with_fkey"
            columns: ["shared_with"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_quiz_shares_shared_with_fkey"
            columns: ["shared_with"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_ai_generations: {
        Row: {
          count: number
          created_at: string
          id: string
          month: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          count?: number
          created_at?: string
          id?: string
          month: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          month?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_ai_generations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_chat_questions: {
        Row: {
          asked_at: string
          id: string
          month: string
          organization_id: string
          user_id: string
        }
        Insert: {
          asked_at?: string
          id?: string
          month?: string
          organization_id: string
          user_id: string
        }
        Update: {
          asked_at?: string
          id?: string
          month?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_chat_questions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_monitored_pages: {
        Row: {
          count: number
          created_at: string
          id: string
          month: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          count?: number
          created_at?: string
          id?: string
          month: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          month?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_monitored_pages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_status: {
        Row: {
          ban_reason: string | null
          banned_at: string | null
          banned_by: string | null
          created_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      organization_invitations_safe: {
        Row: {
          created_at: string | null
          email: string | null
          expires_at: string | null
          id: string | null
          invited_by: string | null
          organization_id: string | null
          role: Database["public"]["Enums"]["complai_role"] | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string | null
          invited_by?: string | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["complai_role"] | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string | null
          invited_by?: string | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["complai_role"] | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "organization_members_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members_public: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string | null
          organization_id: string | null
          role: Database["public"]["Enums"]["complai_role"] | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _write_audit: {
        Args: {
          p_action: string
          p_entity_id: string
          p_entity_type: string
          p_metadata?: Json
          p_org_id: string
        }
        Returns: undefined
      }
      can_approve: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      can_edit_brand: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      can_edit_kb: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      cleanup_old_health_checks: { Args: never; Returns: undefined }
      get_all_subscriptions_admin: {
        Args: never
        Returns: {
          ai_generations_per_month: number
          created_at: string
          current_period_end: string
          current_period_start: string
          max_seats: number
          max_territories: number
          organization_id: string
          organization_name: string
          plan: string
          reg_sources_limit: number
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          subscription_id: string
        }[]
      }
      get_all_users_admin: {
        Args: never
        Returns: {
          avatar_url: string
          ban_reason: string
          banned_at: string
          created_at: string
          email: string
          full_name: string
          organization_count: number
          status: string
          user_id: string
        }[]
      }
      get_org_members: {
        Args: { org_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          role: string
        }[]
      }
      get_user_memberships_admin: {
        Args: { p_user_id: string }
        Returns: {
          joined_at: string
          membership_id: string
          organization_id: string
          organization_name: string
          role: string
        }[]
      }
      get_user_org_ids: { Args: { _user_id: string }; Returns: string[] }
      has_org_role: {
        Args: {
          _org_id: string
          _roles: Database["public"]["Enums"]["complai_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      is_org_admin: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_team_admin: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_team_member: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      log_super_admin_action: {
        Args: {
          p_action: string
          p_after_state?: Json
          p_before_state?: Json
          p_entity_id: string
          p_entity_type: string
          p_extra_metadata?: Json
          p_org_id: string
        }
        Returns: string
      }
      match_kb_docs: {
        Args: {
          match_count?: number
          min_similarity?: number
          org_id: string
          query_embedding: string
        }
        Returns: {
          chunk_text: string
          kb_doc_id: string
          similarity: number
        }[]
      }
    }
    Enums: {
      complai_role: "owner" | "admin" | "marketer" | "compliance" | "viewer"
      organization_type:
        | "operator"
        | "affiliate"
        | "platform_provider"
        | "payment_provider"
        | "game_studio"
        | "legal_firm"
        | "regulator"
        | "testing_lab"
        | "media_agency"
        | "consultancy"
        | "other"
      task_priority: "low" | "medium" | "high"
      task_status: "backlog" | "in_progress" | "review" | "done"
      team_role: "admin" | "member"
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
      complai_role: ["owner", "admin", "marketer", "compliance", "viewer"],
      organization_type: [
        "operator",
        "affiliate",
        "platform_provider",
        "payment_provider",
        "game_studio",
        "legal_firm",
        "regulator",
        "testing_lab",
        "media_agency",
        "consultancy",
        "other",
      ],
      task_priority: ["low", "medium", "high"],
      task_status: ["backlog", "in_progress", "review", "done"],
      team_role: ["admin", "member"],
    },
  },
} as const
