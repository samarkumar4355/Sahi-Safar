import pytest
from backend.app.routing.fares import calculate_metro_fare, calculate_bus_fare
from backend.app.routing.gtfs_db import transit_db, haversine_km
from backend.app.routing.router import router, resolve_coordinates
from backend.app.cities import get_city_adapter


def test_delhi_adapter():
    delhi = get_city_adapter("delhi_ncr")
    assert delhi.city_id == "delhi_ncr"
    auto_fare = delhi.calculate_auto_fare(5.0)
    assert auto_fare["fare"] > 0
    assert auto_fare["provenance"] == "Estimate"


def test_metro_fare_calculation():
    # 0-2 km should be ₹10
    f1 = calculate_metro_fare(1.5, use_smart_card=False)
    assert f1["fare"] == 10

    # 5-12 km normal fare is ₹30, with smart card (10% discount) is ₹27
    f2 = calculate_metro_fare(7.0, use_smart_card=True)
    assert f2["fare"] == 27
    assert f2["token_fare"] == 30
    assert f2["provenance"] == "Verified data"


def test_bus_fare_calculation():
    # Women pink pass
    f_women = calculate_bus_fare(10.0, is_women=True)
    assert f_women["fare"] == 0
    assert f_women["ticket_type"] == "Pink Ticket"

    # Non-AC standard
    f_non_ac = calculate_bus_fare(5.0, is_ac=False)
    assert f_non_ac["fare"] == 10


def test_router_connaught_place_to_aiims():
    result = router.plan_journey("Connaught Place", "AIIMS", preference="cheapest")
    assert "options" in result
    assert len(result["options"]) >= 2
    # Verify provenance tag exists on every option
    for opt in result["options"]:
        assert "provenance" in opt
        assert "total_fare" in opt
        assert "legs" in opt
        assert len(opt["legs"]) > 0

    # Verify local tips included
    assert len(result["local_tips"]) > 0
