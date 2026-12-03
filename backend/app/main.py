import json
import logging
import os
from typing import AsyncGenerator
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

from backend.app.config import settings
from backend.app.routing.gtfs_db import transit_db
from backend.app.routing.router import router, DELHI_LANDMARKS
from backend.app.schemas.chat import ChatRequest
from backend.app.schemas.journey import PlanRequest
from backend.app.schemas.vision import VisionRequest, VisionResponse
from backend.app.agent.loop import run_agent_loop
from backend.app.agent.vision import analyze_transit_image
from backend.app.cities import list_supported_cities, get_city_adapter

# Configure structured logging without logging personal data
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("sahi_safar.api")

app = FastAPI(
    title="Sahi Safar API",
    description="Voice-first AI mobility companion powered by Gemma 4 and official Delhi-NCR GTFS transit data",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.ENVIRONMENT == "development" else settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
@app.get("/status")
async def health_check():
    """System health check and data freshness inspection for DigitalOcean deployment."""
    city_adapter = get_city_adapter("delhi_ncr")
    return {
        "status": "online",
        "service": "Sahi Safar API",
        "llm_provider": settings.LLM_PROVIDER,
        "gemma_primary_model": settings.GEMMA_MODEL,
        "gemma_fallback_model": settings.GEMMA_FALLBACK_MODEL,
        "api_key_configured": settings.has_valid_api_key,
        "supported_cities": list_supported_cities(),
        "transit_data_freshness": "GTFS Static DMRC & DTC 2024-2026",
        "provenance_meta": city_adapter.get_provenance_meta()
    }


@app.get("/api/places/suggest")
async def suggest_places(q: str = Query(..., min_length=1, max_length=100)):
    """Fast autocomplete suggestions for landmarks, metro stations, and key transport hubs in Delhi-NCR."""
    q_lower = q.lower().strip()
    suggestions = []

    # Check curated Delhi landmarks
    for key, (lat, lon, formal_name) in DELHI_LANDMARKS.items():
        if q_lower in key or key in q_lower:
            suggestions.append({
                "name": formal_name,
                "type": "landmark",
                "lat": lat,
                "lon": lon
            })
            if len(suggestions) >= 6:
                break

    # Check metro station database if room
    if len(suggestions) < 6:
        st = transit_db.find_station_by_query(q)
        if st and not any(s["name"] == st["name"] for s in suggestions):
            suggestions.append({
                "name": f"{st['name']} Metro Station",
                "type": "metro",
                "lat": st["lat"],
                "lon": st["lon"]
            })

    return {"suggestions": suggestions}


@app.get("/api/places/reverse")
async def reverse_geocode(lat: float = Query(...), lon: float = Query(...)):
    """Reverse geocode GPS coordinates to nearest known landmark or metro station in Delhi-NCR."""
    nearest = transit_db.find_nearest_metro_stations(lat, lon, limit=1)
    if nearest:
        st = nearest[0]
        if st["distance_km"] < 1.0:
            return {
                "name": f"{st['name']} Metro Station",
                "lat": lat,
                "lon": lon,
                "distance_m": int(st["distance_km"] * 1000)
            }
        else:
            return {
                "name": f"Near {st['name']} ({st['distance_km']} km)",
                "lat": lat,
                "lon": lon,
                "distance_m": int(st["distance_km"] * 1000)
            }

    # Fallback to general area
    return {
        "name": f"Current Location ({round(lat, 4)}, {round(lon, 4)})",
        "lat": lat,
        "lon": lon,
        "distance_m": 0
    }


@app.post("/api/plan")
async def direct_plan(req: PlanRequest):
    """Direct non-AI multimodal planner endpoint for instant verification or testing."""
    try:
        plan = router.plan_journey(
            origin=req.origin,
            destination=req.destination,
            preference=req.preference,
            language=req.language or "Hinglish",
            max_budget_inr=req.max_budget_inr,
            max_minutes=req.max_minutes,
            max_walk_m=req.max_walk_m
        )
        return plan
    except Exception as e:
        logger.error(f"Routing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
async def chat_sse(req: ChatRequest):
    """Voice-first AI agent endpoint streaming Server-Sent Events (SSE).
    Streams live Gemma 4 tool execution steps, structured journey options, and speech text.
    """
    logger.info("Initiating Saathi Agent Loop for query turn")

    async def event_generator() -> AsyncGenerator[str, None]:
        history_list = [{"role": m.role, "content": m.content} for m in (req.history or [])]
        prefs_dict = req.preferences.model_dump() if req.preferences else None

        async for item in run_agent_loop(req.query, history=history_list, user_prefs=prefs_dict):
            event_type = item.get("event", "message")
            data_str = json.dumps(item.get("data", {}))
            yield f"event: {event_type}\ndata: {data_str}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@app.post("/api/vision", response_model=VisionResponse)
async def vision_scan(req: VisionRequest):
    """Gemma 4 Multimodal vision endpoint to scan bus stops, metro boards, and signs,
    cross-verifying with the official Delhi GTFS dataset.
    """
    try:
        result = await analyze_transit_image(req)
        return result
    except Exception as e:
        logger.error(f"Vision error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Production Single-Container SPA Serving
# ---------------------------------------------------------------------------
FRONTEND_DIST = os.path.abspath(
    os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "frontend", "dist")
)

if os.path.exists(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Serve exact file if it exists in dist (e.g. favicon.svg, vite.svg)
        target_file = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.isfile(target_file):
            return FileResponse(target_file)
        # Default SPA entrypoint
        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(index_file):
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Page not found")

