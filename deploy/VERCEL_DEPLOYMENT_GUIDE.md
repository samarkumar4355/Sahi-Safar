# 🚀 100% Free Vercel Deployment Guide for Sahi Safar

This guide enables you to deploy Sahi Safar to **Vercel** completely free of charge (Zero credit card / $0 per month).

---

## 1. Prerequisites
- A free Vercel account at [vercel.com](https://vercel.com).
- Your GitHub repository: [https://github.com/Molly-Arora02/CitySaathiAI](https://github.com/Molly-Arora02/CitySaathiAI).
- Your Google AI Studio API key for Gemma 4.

---

## 2. Deploy Steps (Takes 60 Seconds)

1. Log into your dashboard at **[vercel.com/new](https://vercel.com/new)**.
2. Under **Import Git Repository**, select your GitHub account and click **Import** next to `CitySaathiAI`.
3. In the project configuration screen:
   - **Project Name**: `sahi-safar` (or leave default).
   - **Framework Preset**: Leave as **Other** (Vercel will automatically read `vercel.json`).
   - **Root Directory**: `./` (leave default).
4. Expand **Environment Variables** and add:
   - `GOOGLE_API_KEY`: *(Paste your Google AI Studio Gemma 4 key)*
   - `LLM_PROVIDER`: `google`
   - `GEMMA_MODEL`: `gemma-4-31b-it`
   - `GEMMA_FALLBACK_MODEL`: `gemma-4-26b-a4b-it`
   - `ENVIRONMENT`: `production`
5. Click **Deploy**!

Within ~60 seconds, Vercel will:
- Build the React 18 + Vite frontend with Tailwind.
- Package the FastAPI Python serverless engine at `/api/*`.
- Seed the Delhi-NCR GTFS database in `/tmp`.
- Provide you with a free live `https://sahi-safar-*.vercel.app` domain with instant HTTPS SSL!

---

## 3. Verify Live App
Once deployed, verify:
- **Web App**: Open your live Vercel URL in your browser.
- **Health Endpoint**: `https://<your-app>.vercel.app/api/health`
