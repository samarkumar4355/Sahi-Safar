import pytest
import asyncio
from backend.app.agent.tools import (
    execute_tool,
    GeocodeArgs,
    PlanJourneyArgs,
    MetroFareArgs,
    tool_get_metro_fare,
    tool_plan_journey,
)
from backend.app.agent.loop import run_agent_loop
from backend.app.schemas.vision import VisionRequest
from backend.app.agent.vision import analyze_transit_image


def test_tool_argument_validation():
    # Valid arguments
    res = execute_tool("geocode_place", {"query": "Connaught Place"})
    assert res["resolved_name"] == "Connaught Place (Rajiv Chowk)"
    assert "lat" in res and "lon" in res

    # Missing required argument should return error dict without crashing
    res_err = execute_tool("geocode_place", {})
    assert "error" in res_err

    # Valid plan_journey
    plan_res = execute_tool("plan_journey", {
        "origin": "Connaught Place",
        "destination": "AIIMS",
        "preference": "cheapest"
    })
    assert "options" in plan_res
    assert len(plan_res["options"]) > 0


def test_official_metro_fare_tool():
    res = tool_get_metro_fare("Rajiv Chowk", "AIIMS")
    assert res["token_fare"] == 30
    assert res["smart_card_fare"] == 27
    assert "Verified data" in res["provenance"]


@pytest.mark.asyncio
async def test_golden_journey_loop():
    """Golden Test for Hackathon Benchmark:
    'Connaught Place to AIIMS, cheapest, don't walk much'
    """
    query = "Connaught Place to AIIMS, cheapest, don't walk much"
    events = []

    async for sse_event in run_agent_loop(
        user_query=query,
        history=[],
        user_prefs={"preference": "cheapest", "max_budget_inr": 50, "language": "Hinglish"}
    ):
        events.append(sse_event)

    event_names = [e["event"] for e in events]
    # Check that status, tool_call, journey_options, final_text, and done events are all produced
    assert "status" in event_names
    assert "tool_call" in event_names
    assert "journey_options" in event_names
    assert "final_text" in event_names
    assert "done" in event_names

    # Verify structured journey payload
    journey_event = next(e for e in events if e["event"] == "journey_options")
    journey_data = journey_event["data"]
    assert "options" in journey_data
    assert len(journey_data["options"]) >= 2

    # Check top option
    top_option = journey_data["options"][0]
    assert "total_fare" in top_option
    assert "legs" in top_option
    assert "provenance" in top_option
    assert top_option["total_walking_m"] >= 0

    # Verify speech output mentions rupees without markdown breakdown
    final_event = next(e for e in events if e["event"] == "final_text")
    final_text = final_event["data"]["text"]
    assert len(final_text) > 10
    assert "₹" not in final_text or "rupees" in final_text.lower() or "rs" in final_text.lower()


@pytest.mark.asyncio
async def test_vision_verification_pipeline():
    """Tests Gemma vision verification for DTC Bus 534 sign."""
    req = VisionRequest(
        image_base64="dummy_base64_for_testing",
        user_context="Is this bus 534 going to Nehru Place?"
    )
    result = await analyze_transit_image(req)
    assert result.verification.is_verified is True
    assert "534" in result.verification.matched_name
    assert "Anand Vihar" in result.verification.official_details["terminals"]
    assert "Verified data" in result.verification.provenance
