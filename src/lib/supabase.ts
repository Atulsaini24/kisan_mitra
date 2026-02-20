import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
    },
    db: {
        schema: 'public',
    },
    global: {
        headers: {
            'x-application-name': 'kisanmitra-ai',
        },
    },
});

// Database types
export interface Database {
    public: {
        Tables: {
            farmer_profiles: {
                Row: {
                    id: string;
                    name: string;
                    phone: string;
                    location: any; // PostGIS geography type
                    preferred_language: string;
                    farm_size_acres: number;
                    primary_crops: string[];
                    soil_type: string | null;
                    irrigation_type: string | null;
                    created_at: string;
                    last_active: string;
                };
                Insert: Omit<Database['public']['Tables']['farmer_profiles']['Row'], 'id' | 'created_at' | 'last_active'>;
                Update: Partial<Database['public']['Tables']['farmer_profiles']['Insert']>;
            };
            conversations: {
                Row: {
                    id: string;
                    user_id: string;
                    title: string;
                    language: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['conversations']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['conversations']['Insert']>;
            };
            messages: {
                Row: {
                    id: string;
                    conversation_id: string;
                    role: 'user' | 'assistant' | 'system';
                    content: string;
                    metadata: any;
                    created_at: string;
                };
                Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at'>;
                Update: Partial<Database['public']['Tables']['messages']['Insert']>;
            };
            diagnoses: {
                Row: {
                    id: string;
                    user_id: string;
                    image_url: string;
                    disease_name: string;
                    scientific_name: string | null;
                    confidence: number;
                    severity: string | null;
                    treatment: any; // JSONB
                    crop_type: string | null;
                    field_size: number | null;
                    location_lat: number | null;
                    location_lng: number | null;
                    location_name: string | null;
                    weather_data: any; // JSONB
                    quality_score: number | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['diagnoses']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['diagnoses']['Insert']>;
            };
            diagnosis_follow_ups: {
                Row: {
                    id: string;
                    diagnosis_id: string;
                    user_id: string;
                    image_url: string | null;
                    notes: string | null;
                    recovery_status: string | null;
                    created_at: string;
                };
                Insert: Omit<Database['public']['Tables']['diagnosis_follow_ups']['Row'], 'id' | 'created_at'>;
                Update: Partial<Database['public']['Tables']['diagnosis_follow_ups']['Insert']>;
            };
            crops: {
                Row: {
                    id: string;
                    user_id: string;
                    crop_type: string;
                    variety: string;
                    planted_date: string;
                    expected_harvest_date: string;
                    area_acres: number;
                    status: string;
                    health_score: number | null;
                    notes: string | null;
                    images: string[];
                    created_at: string;
                };
                Insert: Omit<Database['public']['Tables']['crops']['Row'], 'id' | 'created_at'>;
                Update: Partial<Database['public']['Tables']['crops']['Insert']>;
            };
            articles: {
                Row: {
                    id: string;
                    title_en: string;
                    title_hi: string | null;
                    title_ta: string | null;
                    title_te: string | null;
                    title_kn: string | null;
                    title_mr: string | null;
                    title_bn: string | null;
                    content_en: string;
                    content_hi: string | null;
                    content_ta: string | null;
                    content_te: string | null;
                    content_kn: string | null;
                    content_mr: string | null;
                    content_bn: string | null;
                    category: string;
                    tags: string[];
                    read_time_minutes: number;
                    author: string;
                    published_at: string;
                    views: number;
                    likes: number;
                };
                Insert: Omit<Database['public']['Tables']['articles']['Row'], 'id' | 'views' | 'likes'>;
                Update: Partial<Database['public']['Tables']['articles']['Insert']>;
            };
        };
    };
}
