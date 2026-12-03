# DigitalOcean Deployment Guide: Sahi Safar

This guide provides step-by-step instructions for deploying Sahi Safar to **DigitalOcean App Platform** or configuring **DigitalOcean Gradient serverless inference** for hosted Gemma 4 models.

---

## Option 1: DigitalOcean App Platform (Recommended)

### 1. Prerequisites
1. A DigitalOcean account ([digitalocean.com](https://cloud.digitalocean.com)).
2. A Google AI Studio API key for Gemma 4 ([aistudio.google.com](https://aistudio.google.com)).
3. DigitalOcean `doctl` CLI installed (`brew install doctl`), or deployment via GitHub repo in the DO Web Console.

### 2. Deploy via Web Console (Fastest)
1. Fork or push this repository to your GitHub account.
2. In DigitalOcean Cloud Console, click **Create** → **Apps**.
3. Select **GitHub** as the source and choose your repository.
4. DigitalOcean App Platform will automatically detect the root `Dockerfile`.
5. Under **Environment Variables**, add:
   - `GOOGLE_API_KEY`: `<Your Google AI Studio API key>` (Mark as **Secret / Encrypted**)
   - `LLM_PROVIDER`: `google`
   - `GEMMA_MODEL`: `gemma-4-31b-it`
   - `GEMMA_FALLBACK_MODEL`: `gemma-4-26b-a4b-it`
   - `ENVIRONMENT`: `production`
6. Select the **BLR1 (Bangalore)** or **SGP1 (Singapore)** region for the lowest latency in India.
7. Choose the **Basic** plan ($5/month container).
8. Click **Deploy App**. Within 3 minutes, your live URL will be active with SSL enabled!

### 3. Deploy via DO CLI (`doctl`)
```bash
# Authenticate doctl
doctl auth init

# Deploy using the spec
doctl apps create --spec deploy/digitalocean-app.yaml
```

---

## Option 2: DigitalOcean Gradient Serverless Inference (Self-Hosted Gemma 4)

If you are running Gemma 4 on DigitalOcean's Gradient serverless inference or a private vLLM droplet:

1. Deploy the Gemma 4 container image on DO Gradient or a GPU Droplet (1x NVIDIA H100 / A100).
2. Note your inference endpoint URL: `https://inference.do.gradient.ai/v1`
3. Set the following environment variables in DigitalOcean App Platform:
   ```env
   LLM_PROVIDER=openai_compatible
   OPENAI_BASE_URL=https://inference.do.gradient.ai/v1
   OPENAI_API_KEY=your_gradient_token
   GEMMA_MODEL=gemma-4-31b-it
   ```
4. Redeploy the app. Sahi Safar's `OpenAICompatibleAdapter` will route all agent tool calls directly to your DigitalOcean-hosted Gemma endpoint.

---

## Health Check & Verification
After deployment, inspect your live status endpoint:
```bash
curl https://<your-app-domain>.ondigitalocean.app/api/health
```
You will receive:
```json
{
  "status": "online",
  "service": "Sahi Safar API",
  "llm_provider": "google",
  "gemma_primary_model": "gemma-4-31b-it",
  "gemma_fallback_model": "gemma-4-26b-a4b-it",
  "api_key_configured": true,
  "transit_data_freshness": "GTFS Static DMRC & DTC 2024-2026"
}
```
