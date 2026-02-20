# KisanMitra AI - Decentralized Farm Advisory Platform

> **Production-grade AI-powered agricultural advisory system for rural farming communities**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB)](https://reactjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E)](https://supabase.com/)

## 🌾 Overview

KisanMitra AI is a decentralized, offline-first farm advisory platform that delivers real-time, AI-powered agricultural guidance to farmers in resource-constrained environments. Built to bridge literacy, language, and infrastructure gaps while delivering scientifically-grounded agronomic intelligence.

### Key Features

- 🤖 **AI-Powered Conversations** - Natural language processing with GPT-4/Claude for expert farming advice
- 📸 **Crop Disease Detection** - Computer vision-based visual diagnosis with treatment recommendations
- 🎤 **Voice Interface** - Multilingual voice input/output supporting 7 Indian languages
- 📡 **Offline-First** - Full functionality without internet using IndexedDB and service workers
- 🌦️ **Smart Weather Insights** - Real-time forecasts with crop-specific recommendations
- 📚 **Knowledge Base** - Comprehensive farming guides in multiple languages
- 🔒 **Privacy-First** - End-to-end encryption with row-level security

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier works)
- API keys for:
  - OpenAI or Anthropic (for AI chat)
  - Roboflow (for crop disease detection)
  - OpenWeatherMap (for weather data)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/agribuddy-ai.git
cd agribuddy-ai

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your API keys

# Start development server
npm run dev
```

### Environment Setup

Edit `.env` and configure:

```env
# Supabase (already configured)
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-key

# AI Services
VITE_OPENAI_API_KEY=sk-...  # Get from https://platform.openai.com

# Computer Vision
VITE_ROBOFLOW_API_KEY=...   # Get from https://roboflow.com

# Weather
VITE_WEATHER_API_KEY=...    # Get from https://openweathermap.org
```

### Database Setup

```bash
# Run migrations in Supabase SQL Editor
# Copy contents of supabase/migrations/001_initial_schema.sql
# Paste and execute in your Supabase project
```

## 📱 Features in Detail

### 1. Conversational AI Advisory

- **Real-time streaming responses** from GPT-4/Claude
- **Context-aware conversations** with memory
- **Multilingual support** (English, Hindi, Tamil, Telugu, Kannada, Marathi, Bengali)
- **Domain-specific training** on agricultural knowledge
- **Offline queue** for questions asked without internet

**Tech Stack:** OpenAI API, React Query, IndexedDB

### 2. Crop Disease Detection

- **Computer vision analysis** using custom-trained models
- **Multi-disease detection** with confidence scores
- **Treatment recommendations** with cost estimates
- **Prevention tips** and best practices
- **Image storage** in Supabase with CDN delivery

**Supported Crops:** Rice, Wheat, Cotton, Tomato, Potato, Maize, Soybean, Sugarcane

**Tech Stack:** Roboflow API, TensorFlow.js, Supabase Storage

### 3. Voice Interface

- **Speech-to-text** in regional languages
- **Text-to-speech** responses
- **Noise cancellation** and audio preprocessing
- **Hands-free operation** for field use

**Tech Stack:** Web Speech API, Azure Speech Services (optional)

### 4. Weather Intelligence

- **7-day forecasts** with hourly breakdowns
- **Crop-specific insights** (planting, irrigation, harvest timing)
- **Weather alerts** for extreme conditions
- **Historical data** and trend analysis
- **Offline caching** for last-known forecast

**Tech Stack:** OpenWeatherMap API, IndexedDB caching

### 5. Offline-First Architecture

- **Progressive Web App** (PWA) with service workers
- **Background sync** when connection restored
- **Local data storage** with IndexedDB
- **Optimistic UI updates** for instant feedback
- **Conflict resolution** for data synchronization

**Tech Stack:** Workbox, IndexedDB, Service Workers

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client Layer (PWA)                    │
│  React + TypeScript + Tailwind + shadcn/ui              │
│  Service Worker + IndexedDB + Web Speech API            │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                   Edge Layer (CDN)                       │
│  Vercel Edge Functions + Cloudflare CDN                 │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│              Backend Layer (Supabase)                    │
│  PostgreSQL + PostGIS + Row Level Security              │
│  Realtime + Storage + Auth                              │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                  AI Services Layer                       │
│  OpenAI GPT-4 + Roboflow Vision + Azure Speech          │
└─────────────────────────────────────────────────────────┘
```

## 📊 Database Schema

See [supabase/migrations/001_initial_schema.sql](./supabase/migrations/001_initial_schema.sql) for complete schema.

**Core Tables:**
- `farmer_profiles` - User profiles with farm details
- `conversations` - Chat conversation threads
- `messages` - Individual chat messages
- `diagnoses` - Crop disease detection results
- `crops` - Farmer's crop tracking
- `articles` - Knowledge base content
- `weather_forecasts` - Cached weather data
- `community_posts` - Farmer community posts

## 🔐 Security

- **Row Level Security (RLS)** on all tables
- **JWT-based authentication** via Supabase Auth
- **Encrypted data** at rest and in transit
- **API key rotation** support
- **Rate limiting** on Edge Functions
- **Input sanitization** and XSS protection

## 🌍 Internationalization

Supported languages:
- 🇬🇧 English
- 🇮🇳 Hindi (हिन्दी)
- 🇮🇳 Tamil (தமிழ்)
- 🇮🇳 Telugu (తెలుగు)
- 🇮🇳 Kannada (ಕನ್ನಡ)
- 🇮🇳 Marathi (मराठी)
- 🇮🇳 Bengali (বাংলা)

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run E2E tests
npm run test:e2e

# Run with coverage
npm run test:coverage
```

## 📦 Deployment

### Production Build

```bash
npm run build
```

### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Environment Variables

Set these in your Vercel project settings:
- All variables from `.env`
- `NODE_ENV=production`

## 💰 Cost Estimation

### For 10,000 Active Users/Month

- **Infrastructure**: ~$45/month (Vercel Pro + Supabase Pro)
- **OpenAI API**: ~$500/month (50 queries/user)
- **Computer Vision**: ~$150/month (10 scans/user)
- **Weather API**: ~$100/month
- **Total**: ~$795/month

### Scaling to 100,000 Users

- **Infrastructure**: ~$200/month
- **AI Services**: ~$7,500/month
- **Total**: ~$7,700/month

## 📈 Success Metrics

- **User Engagement**: DAU, questions/user, scans/user
- **Impact**: Crop yield improvement, reduced pesticide usage
- **Technical**: 99.9% uptime, <3s response time, <0.1% error rate

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## 📄 License

This project is licensed under the MIT License - see [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- Agricultural extension officers and farmers who provided domain expertise
- Open-source community for amazing tools and libraries
- Supabase, OpenAI, and Roboflow for their excellent platforms

## 📞 Support

- **Documentation**: [docs.kisanmitra.ai](https://docs.kisanmitra.ai)
- **Issues**: [GitHub Issues](https://github.com/yourusername/agribuddy-ai/issues)
- **Email**: support@kisanmitra.ai

---

**Built with ❤️ for farmers by developers who care about agriculture**
