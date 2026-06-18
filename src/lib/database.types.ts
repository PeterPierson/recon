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
          source_url: string | null
          fetch_status: string | null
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
          source_url?: string | null
          fetch_status?: string | null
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
          source_url?: string | null
          fetch_status?: string | null
          manual_entry?: boolean
          cached_for_offline_at?: string | null
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
