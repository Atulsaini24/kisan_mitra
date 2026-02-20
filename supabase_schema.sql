-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table (Custom Auth)
-- Replaces usage of auth.users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password TEXT NOT NULL, -- In production, hash this!
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login TIMESTAMP WITH TIME ZONE
);

-- 2. Updated Diagnoses Table
-- Removed FK to auth.users, now references public.users or no FK for flexibility
CREATE TABLE IF NOT EXISTS diagnoses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Managed by client/backend
  image_url TEXT NOT NULL,
  disease_name TEXT NOT NULL,
  scientific_name TEXT,
  confidence FLOAT NOT NULL,
  severity TEXT, -- 'low', 'medium', 'high', 'critical'
  treatment JSONB, -- Store full treatment object
  crop_type TEXT,
  field_size FLOAT,
  location_lat FLOAT,
  location_lng FLOAT,
  location_name TEXT,
  weather_data JSONB, -- Store temp, humidity, etc.
  quality_score FLOAT, -- From image validation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Diagnosis Follow-ups (for tracking progress)
CREATE TABLE IF NOT EXISTS diagnosis_follow_ups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  diagnosis_id UUID REFERENCES diagnoses(id) ON DELETE CASCADE,
  user_id UUID, -- Managed by client/backend
  image_url TEXT,
  notes TEXT,
  recovery_status TEXT, -- 'improving', 'same', 'worsening'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Storage Bucket for Images
-- Make sure to create a bucket named 'diagnosis-images' in the Storage section
INSERT INTO storage.buckets (id, name, public)
VALUES ('diagnosis-images', 'diagnosis-images', true)
ON CONFLICT (id) DO NOTHING;

-- 5. Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnosis_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- CUSTOM AUTH POLICIES (Public Access controlled by Client ID)
-- Since we are bypassing auth.users, we allow public operations but 
-- the client is responsible for filtering by user_id.
-- Ideally, we would use a custom JWT, but for simplicity:

-- Policies for users
CREATE POLICY "Enable all access for users table" ON users FOR ALL USING (true) WITH CHECK (true);

-- Policies for diagnoses
CREATE POLICY "Enable all access for diagnoses table" ON diagnoses FOR ALL USING (true) WITH CHECK (true);

-- Policies for follow-ups
CREATE POLICY "Enable all access for follow-ups table" ON diagnosis_follow_ups FOR ALL USING (true) WITH CHECK (true);

-- Storage Policies
CREATE POLICY "Public Upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'diagnosis-images');

CREATE POLICY "Public View"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'diagnosis-images');

-- 5. Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON diagnoses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_diagnoses_disease_name ON diagnoses(disease_name);
