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
      profiles: {
        Row: {
          id: string
          weight_kg: number | null
          ftp: number | null
          experience_level: string | null
          unit_preference: 'imperial' | 'metric'
          tier: 'free' | 'premium'
          created_at: string
        }
        Insert: {
          id: string
          weight_kg?: number | null
          ftp?: number | null
          experience_level?: string | null
          unit_preference?: 'imperial' | 'metric'
          tier?: 'free' | 'premium'
          created_at?: string
        }
        Update: {
          weight_kg?: number | null
          ftp?: number | null
          experience_level?: string | null
          unit_preference?: 'imperial' | 'metric'
          tier?: 'free' | 'premium'
        }
        Relationships: []
      }
      races: {
        Row: {
          id: string
          user_id: string
          name: string
          race_date: string | null
          location: string | null
          distance_km: number | null
          elevation_gain_m: number | null
          discipline: 'mtb' | 'gravel' | null
          gpx_url: string | null
          race_description: string | null
          source_url: string | null
          fetch_status: string | null
          import_json: Json | null
          manual_entry: boolean
          cached_for_offline_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          race_date?: string | null
          location?: string | null
          distance_km?: number | null
          elevation_gain_m?: number | null
          discipline?: 'mtb' | 'gravel' | null
          gpx_url?: string | null
          race_description?: string | null
          source_url?: string | null
          fetch_status?: string | null
          import_json?: Json | null
          manual_entry?: boolean
          cached_for_offline_at?: string | null
          created_at?: string
        }
        Update: {
          name?: string
          race_date?: string | null
          location?: string | null
          distance_km?: number | null
          elevation_gain_m?: number | null
          discipline?: 'mtb' | 'gravel' | null
          gpx_url?: string | null
          race_description?: string | null
          source_url?: string | null
          fetch_status?: string | null
          import_json?: Json | null
          manual_entry?: boolean
          cached_for_offline_at?: string | null
        }
        Relationships: []
      }
      race_briefs: {
        Row: {
          id: string
          race_id: string
          course_analysis_json: Json | null
          pacing_strategy_json: Json | null
          fueling_plan_json: Json | null
          weather_json: Json | null
          checklist_json: Json | null
          generated_at: string | null
          last_refreshed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          race_id: string
          course_analysis_json?: Json | null
          pacing_strategy_json?: Json | null
          fueling_plan_json?: Json | null
          weather_json?: Json | null
          checklist_json?: Json | null
          generated_at?: string | null
          last_refreshed_at?: string | null
          created_at?: string
        }
        Update: {
          course_analysis_json?: Json | null
          pacing_strategy_json?: Json | null
          fueling_plan_json?: Json | null
          weather_json?: Json | null
          checklist_json?: Json | null
          generated_at?: string | null
          last_refreshed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'race_briefs_race_id_fkey'
            columns: ['race_id']
            referencedRelation: 'races'
            referencedColumns: ['id']
          }
        ]
      }
      ai_sources: {
        Row: {
          id: string
          race_brief_id: string
          claim_id: string | null
          source_type: string | null
          source_url: string | null
          excerpt: string | null
          confidence: string | null
          created_at: string
        }
        Insert: {
          id?: string
          race_brief_id: string
          claim_id?: string | null
          source_type?: string | null
          source_url?: string | null
          excerpt?: string | null
          confidence?: string | null
          created_at?: string
        }
        Update: {
          claim_id?: string | null
          source_type?: string | null
          source_url?: string | null
          excerpt?: string | null
          confidence?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'ai_sources_race_brief_id_fkey'
            columns: ['race_brief_id']
            referencedRelation: 'race_briefs'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
