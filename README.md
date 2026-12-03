# 🌟 Sahi Safar (सही सफ़र)
### Bright, Joyful, Voice-First AI Mobility Companion for Delhi-NCR & Pan-India

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel%20Production-00C7B7.svg)](https://citysaathi-gamma.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Model](https://img.shields.io/badge/Model-Gemma%204%20(31B%20%2F%2026B--A4B)-B388FF.svg)](https://ai.google.dev)
[![Deployment](https://img.shields.io/badge/Deploy-Vercel%20Serverless-black.svg)](https://citysaathi-gamma.vercel.app)
[![Theme](https://img.shields.io/badge/Theme-Light%20Only-FFC93C.svg)]()
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local-2EC4B6.svg)]()

> Built for the Open-Source AI Hackathon: **Best Use of Gemma 4**, **Best Open-Source AI Project**, and **DigitalOcean Deployment**.

---

## ⚡ What is Sahi Safar?

Commuting in Delhi-NCR can be intimidating: complex metro interchanges, crowded bus networks, confusing auto fares, and language barriers. 

**Sahi Safar** is your street-smart local Delhiite friend. Tap the pulsing Voice Orb and speak naturally in **Hinglish, Hindi, or English**:
> *"Mujhe Connaught Place se AIIMS jaana hai, sabse sasta, aur zyada chalna nahi hai."*

In seconds, Saathi thinks with **Gemma 4**, checks official **Delhi GTFS** transit databases, and gives you a grounded, spoken answer with swipeable route cards and an interactive map.

---

## 🚀 Key Features

* 🎙️ **Voice-First Voice Orb:** Big interactive orb with a live 5-bar Web Audio API waveform visualizer reacting in real time to your voice.
* 🤖 **Autonomous Gemma 4 Agent Loop:** Multi-turn tool calling with streaming Server-Sent Events (`Understanding` → `Finding Stations` → `Comparing Fares`).
* 🔄 **Zero-Downtime Fallback:** Automatic fallback from `gemma-4-31b-it` to `gemma-4-26b-a4b-it` (MoE) on HTTP 429/5xx with exponential backoff.
* 📸 **Point & Ask (Multimodal Vision):** Snap a photo of a bus stop or metro board. Gemma reads the board, and the backend verifies the stops against official GTFS data before explaining it to you.
* 🗺️ **Animated MapLibre GL Maps:** Color-coded transit paths (Yellow Line, Blue Line, DTC Bus, Walk) that draw themselves leg-by-leg with custom pins.
* 🧭 **Hands-Free Navigation Mode:** High-contrast turn-by-turn guidance card with auto-spoken instructions and voice commands (*"I got off" / "Next step"*).
* 🔒 **100% Privacy-First:** No accounts, no database of user trips, no location tracking. Preferences live exclusively in browser `localStorage`, with an instant **"Delete my data"** wipe button.
* 🏷️ **Transparent Data Provenance:** Every single number has a provenance badge (`Verified data`, `Estimate`, or `Demo`). Zero made-up bus numbers or fares.
* 🎨 **Joyful Light Theme:** Cream `#FFFBF2`, Sunshine Yellow `#FFC93C`, Mint `#2EC4B6`, Coral `#FF6B6B`, and Navy `#1F2A44`. Zero dark surfaces.

---

## 📐 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                           │
│  React 18 + Vite + TypeScript + Tailwind (Light Theme)     │
│  Web Speech STT/TTS • Web Audio Waveform • MapLibre GL      │
└──────────────────────────────┬──────────────────────────────┘
                               │ SSE POST /api/chat
                               │ POST /api/vision
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      FastAPI Gateway                        │
│   Rate Limiting • Strict CORS • Security XML Wrapping       │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                  Autonomous Agent Loop                      │
│   Multi-turn Loop (Max 6 Iterations) • Pydantic Validation   │
│   SSE Status Streaming ('Understanding' → 'Checking Fares') │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼ Tool Dispatch                ▼ LLM Calls
┌──────────────────────────────┐ ┌──────────────────────────────┐
│        Tool Registry         │ │      LLM Client Manager      │
│  • geocode_place             │ │  • GoogleAIStudioAdapter     │
│  • plan_journey              │ │    (Primary: gemma-4-31b-it) │
│  • get_metro_fare            │ │  • Fallback Engine:          │
│  • nearby_places             │ │    (gemma-4-26b-a4b-it)      │
│  • walking_route             │ │  • OpenAICompatibleAdapter   │
│  • get_ride_deeplinks        │ │    (DigitalOcean Gradient)   │
└──────────────┬───────────────┘ └──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│                City Intelligence Layer                      │
│   • DelhiNCRAdapter (DMRC 10 Lines, DTC Buses, Auto Fare)   │
│   • MumbaiAdapter Stub (Local Trains, BEST, Kaali-Peeli)    │
│   • PuneAdapter Stub (MahaMetro, PMPML)                     │
└──────────────┬──────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│             GTFS Database & Routing Engine                  │
│   SQLite Spatial Indexing • DMRC Gazetted Fare Slabs        │
│   DTC Fare Tables • OSRM Foot Profile • Haversine Distance  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🏷️ Data Provenance & Anti-Hallucination

Sahi Safar guarantees zero-hallucination transit facts:

| Mode | Source | Badge |
|---|---|---|
| **Delhi Metro (DMRC)** | Official DMRC Network & Gazetted Tariff (0-2km: ₹10, 2-5km: ₹20, 5-12km: ₹30, 12-21km: ₹40, 21-32km: ₹50, >32km: ₹60; Smart Card 10% discount) | `Verified data` |
| **DTC Buses** | Delhi Government Open Transit Data Portal (OTD) GTFS & gazetted bus tariffs (Non-AC: ₹5-15, AC: ₹10-25, Women Pink Ticket: ₹0) | `Verified data` |
| **Walking Routes** | OSRM Foot Profile along Delhi pedestrian concourses | `Verified data` |
| **Auto-Rickshaw** | Delhi Transport Dept notified rate card (₹30 first 1.5km + ₹11/km) | `Estimate` |
| **Shared E-Rickshaw** | Documented standard last-mile flat fare (₹10-15 per seat outside metro gates) | `Estimate` |
| **Ride Deep Links** | Official Uber, Ola, Rapido app deep links (no scraping) | `Official deep links` |

---

## 🎬 60-Second Demo Script

1. **Say (Hinglish):** *"Mujhe Connaught Place se AIIMS jaana hai, sabse sasta, aur zyada chalna nahi hai."*
2. **Watch Saathi think:** Live tool steps flash (`Understanding` → `Locating Connaught Place` → `Calculating transit options` → `Checking DMRC fares`).
3. **Listen to Saathi:** Saathi speaks warmly in Hinglish without reciting markdown or raw symbols, presenting 3 journey cards and drawing the route on the MapLibre map.
4. **Follow-Up Query:** Say *"Isse bhi sasta?"* — Saathi uses conversation context to recommend direct DTC Bus 502/615 for just ₹10 (or free with Pink Ticket for women).
5. **Point & Ask:** Click the Camera button and scan a bus board (or click *"Demo Bus 534 Sign"*). Gemma reads the sign, the backend verifies it against GTFS, and confirms the route stops and fares.
6. **Navigation Mode:** Click *"Start Navigation"* on any card for high-contrast turn-by-turn guidance with voice instructions.

---

## 🛠️ Quickstart (One-Command Setup)

### Prerequisites
- Python 3.10+
- Node.js 18+

### Setup & Run
```bash
# 1. Setup Python venv and install frontend dependencies
make setup

# 2. Add your Google AI Studio API key
cp backend/.env.example backend/.env
# Edit backend/.env and set GOOGLE_API_KEY=your_key_here

# 3. Ingest GTFS transit data
make ingest

# 4. Run tests
make test

# 5. Start development servers
# Terminal 1: Backend
make dev-backend

# Terminal 2: Frontend
make dev-frontend
```
Open [http://localhost:5173](http://localhost:5173) in your browser!

---

## 🚢 DigitalOcean Deployment

### 1. DigitalOcean App Platform
Sahi Safar includes a pre-configured `deploy/digitalocean-app.yaml` specification and a multi-stage `Dockerfile`.

1. Push your repository to GitHub.
2. In DigitalOcean Cloud Console, select **Apps** → **Create App** → **GitHub**.
3. Set your environment variables:
   - `GOOGLE_API_KEY`: `<Your API Key>` (Secret)
   - `LLM_PROVIDER`: `google`
   - `GEMMA_MODEL`: `gemma-4-31b-it`
   - `GEMMA_FALLBACK_MODEL`: `gemma-4-26b-a4b-it`
4. Deploy to Bangalore (**BLR1**).

### 2. DigitalOcean Gradient Serverless Inference
If hosting Gemma 4 directly on DigitalOcean's Gradient serverless inference, configure:
```env
LLM_PROVIDER=openai_compatible
OPENAI_BASE_URL=https://inference.do.gradient.ai/v1
OPENAI_API_KEY=your_gradient_token
GEMMA_MODEL=gemma-4-31b-it
```
See [`deploy/DEPLOYMENT_GUIDE.md`](./deploy/DEPLOYMENT_GUIDE.md) for full details.

---

## 🇮🇳 Pan-India Scaling: Add Your City

Sahi Safar is designed for all of India. Check out our **[Add Your City Guide](./docs/ADD_YOUR_CITY.md)** to implement a `CityAdapter` for Mumbai, Pune, Bengaluru, Kolkata, Chennai, or your hometown!

---

## 📜 License
Licensed under the [MIT License](./LICENSE). Copyright (c) 2026 Sahi Safar Contributors.
