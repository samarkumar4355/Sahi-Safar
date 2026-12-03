# Sahi Safar Technical Architecture

Sahi Safar is built as a voice-first, privacy-respecting, zero-hallucination AI mobility companion.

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
│   CityAdapter Base Class:                                   │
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

## 1. Gemma 4 Integration Deep-Dive
- **Provider-Agnostic LLM Client:** `backend/app/llm/client.py` decouples model invocation from provider APIs.
- **Native Function Calling:** Tools are declared using JSON Schema parameters, validated by Pydantic.
- **Automatic Fallback:** If `gemma-4-31b-it` returns HTTP 429 (rate limit) or 5xx, the client automatically executes exponential backoff and retries with `gemma-4-26b-a4b-it` (MoE architecture with ~4B active parameters per token).
- **Vision Multimodal Reading:** In `POST /api/vision`, Gemma 4 processes image base64 data to extract visible route numbers, which are verified against official GTFS stops before responding.

---

## 2. Privacy Architecture
- **Stateless Backend:** No database of user conversations, no accounts, and no logging of GPS coordinates.
- **Client-Side Preferences:** Stored only in `window.localStorage`.
- **Wipe Button:** One-click `clearAllData()` clears local storage instantly.
