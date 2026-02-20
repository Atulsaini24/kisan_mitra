-- KisanMitra AI - Database Schema
-- This script creates all necessary tables, indexes, and RLS policies

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============================================================================
-- FARMER PROFILES
-- ============================================================================

CREATE TABLE IF NOT EXISTS farmer_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  location GEOGRAPHY(POINT, 4326),
  district TEXT,
  state TEXT,
  preferred_language TEXT DEFAULT 'en',
  farm_size_acres DECIMAL(10, 2),
  primary_crops TEXT[],
  soil_type TEXT,
  irrigation_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_location ON farmer_profiles USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_phone ON farmer_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_district ON farmer_profiles(district);

-- RLS Policies
ALTER TABLE farmer_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON farmer_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON farmer_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON farmer_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- CONVERSATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
  title TEXT,
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations"
  ON conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own conversations"
  ON conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON conversations FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- MESSAGES
-- ============================================================================

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages from own conversations"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in own conversations"
  ON messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

-- ============================================================================
-- DIAGNOSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS diagnoses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  crop_type TEXT,
  detected_diseases JSONB NOT NULL,
  confidence_scores JSONB NOT NULL,
  recommendations JSONB NOT NULL,
  location GEOGRAPHY(POINT, 4326),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON diagnoses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_diagnoses_location ON diagnoses USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_diagnoses_crop_type ON diagnoses(crop_type);

ALTER TABLE diagnoses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own diagnoses"
  ON diagnoses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own diagnoses"
  ON diagnoses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- CROPS
-- ============================================================================

CREATE TABLE IF NOT EXISTS crops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
  crop_type TEXT NOT NULL,
  variety TEXT,
  planted_date DATE NOT NULL,
  expected_harvest_date DATE,
  area_acres DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT 'planted' CHECK (status IN ('planted', 'growing', 'flowering', 'harvesting', 'harvested')),
  health_score INTEGER CHECK (health_score >= 0 AND health_score <= 100),
  notes TEXT,
  images TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crops_user_id ON crops(user_id);
CREATE INDEX IF NOT EXISTS idx_crops_status ON crops(status);
CREATE INDEX IF NOT EXISTS idx_crops_planted_date ON crops(planted_date DESC);

ALTER TABLE crops ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own crops"
  ON crops FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own crops"
  ON crops FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own crops"
  ON crops FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own crops"
  ON crops FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- ARTICLES (Knowledge Base)
-- ============================================================================

CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_en TEXT NOT NULL,
  title_hi TEXT,
  title_ta TEXT,
  title_te TEXT,
  title_kn TEXT,
  title_mr TEXT,
  title_bn TEXT,
  content_en TEXT NOT NULL,
  content_hi TEXT,
  content_ta TEXT,
  content_te TEXT,
  content_kn TEXT,
  content_mr TEXT,
  content_bn TEXT,
  category TEXT NOT NULL,
  tags TEXT[],
  read_time_minutes INTEGER,
  author TEXT,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_tags ON articles USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_featured ON articles(featured) WHERE featured = TRUE;

-- Full text search
CREATE INDEX IF NOT EXISTS idx_articles_search_en ON articles USING GIN(to_tsvector('english', title_en || ' ' || content_en));

ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published articles"
  ON articles FOR SELECT
  USING (TRUE);

-- ============================================================================
-- WEATHER CACHE
-- ============================================================================

CREATE TABLE IF NOT EXISTS weather_forecasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  forecast_date DATE NOT NULL,
  data JSONB NOT NULL,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(location, forecast_date)
);

CREATE INDEX IF NOT EXISTS idx_weather_location ON weather_forecasts USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_weather_forecast_date ON weather_forecasts(forecast_date);

-- ============================================================================
-- COMMUNITY POSTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS community_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  images TEXT[],
  category TEXT,
  tags TEXT[],
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_posts_user_id ON community_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_community_posts_category ON community_posts(category);
CREATE INDEX IF NOT EXISTS idx_community_posts_created_at ON community_posts(created_at DESC);

ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view posts"
  ON community_posts FOR SELECT
  USING (TRUE);

CREATE POLICY "Users can create own posts"
  ON community_posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts"
  ON community_posts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own posts"
  ON community_posts FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- STORAGE BUCKETS
-- ============================================================================

-- Create storage bucket for crop images
INSERT INTO storage.buckets (id, name, public)
VALUES ('crop-images', 'crop-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS for crop images
CREATE POLICY "Anyone can view crop images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'crop-images');

CREATE POLICY "Authenticated users can upload crop images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'crop-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update own crop images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'crop-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own crop images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'crop-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_crops_updated_at
  BEFORE UPDATE ON crops
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_community_posts_updated_at
  BEFORE UPDATE ON community_posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to update last_active on farmer_profiles
CREATE OR REPLACE FUNCTION update_last_active()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE farmer_profiles
  SET last_active = NOW()
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_last_active_on_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_last_active();

-- ============================================================================
-- SAMPLE DATA (Optional - for development)
-- ============================================================================

-- Insert sample articles
INSERT INTO articles (title_en, content_en, category, tags, read_time_minutes, author, featured)
VALUES
  (
    'Best Practices for Rice Cultivation',
    'Complete guide to growing healthy rice crops with optimal yield...',
    'Crop Management',
    ARRAY['rice', 'cultivation', 'best-practices'],
    8,
    'Dr. Rajesh Kumar',
    TRUE
  ),
  (
    'Identifying Common Crop Diseases',
    'Visual guide to recognizing and treating plant diseases...',
    'Pest & Disease',
    ARRAY['disease', 'identification', 'treatment'],
    6,
    'Dr. Priya Sharma',
    TRUE
  ),
  (
    'Drip Irrigation Systems',
    'Water-efficient irrigation for maximum crop yield...',
    'Irrigation',
    ARRAY['irrigation', 'drip', 'water-management'],
    7,
    'Eng. Amit Patel',
    FALSE
  )
ON CONFLICT DO NOTHING;
