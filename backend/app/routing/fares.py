import math
from typing import Dict, Any, Optional

# Official DMRC Fare Slabs (Delhi Metro Rail Corporation Gazetted Tariff)
DMRC_SLABS = [
    {"min_km": 0.0, "max_km": 2.0, "normal_fare": 10, "holiday_fare": 10},
    {"min_km": 2.0, "max_km": 5.0, "normal_fare": 20, "holiday_fare": 10},
    {"min_km": 5.0, "max_km": 12.0, "normal_fare": 30, "holiday_fare": 20},
    {"min_km": 12.0, "max_km": 21.0, "normal_fare": 40, "holiday_fare": 30},
    {"min_km": 21.0, "max_km": 32.0, "normal_fare": 50, "holiday_fare": 40},
    {"min_km": 32.0, "max_km": 999.0, "normal_fare": 60, "holiday_fare": 50},
]


def calculate_metro_fare(distance_km: float, is_holiday: bool = False, use_smart_card: bool = True) -> Dict[str, Any]:
    """Calculates official Delhi Metro fare based on track distance and DMRC gazetted fare tables."""
    dist = max(0.1, distance_km)
    base_fare = 60
    for slab in DMRC_SLABS:
        if slab["min_km"] <= dist <= slab["max_km"]:
            base_fare = slab["holiday_fare"] if is_holiday else slab["normal_fare"]
            break

    smart_card_fare = base_fare
    if use_smart_card:
        # DMRC offers 10% discount on Smart Card tokens
        smart_card_fare = math.floor(base_fare * 0.9)

    return {
        "fare": smart_card_fare if use_smart_card else base_fare,
        "token_fare": base_fare,
        "smart_card_fare": smart_card_fare,
        "currency": "INR",
        "distance_km": round(dist, 2),
        "is_holiday_discount": is_holiday,
        "provenance": "Verified data",
        "source": "DMRC Gazetted Tariff 2024-2026",
    }


def calculate_bus_fare(distance_km: float, is_ac: bool = False, is_women: bool = False) -> Dict[str, Any]:
    """Calculates DTC / Cluster bus fare as per Delhi Govt Transport Department notification."""
    if is_women:
        return {
            "fare": 0,
            "currency": "INR",
            "distance_km": round(distance_km, 2),
            "ticket_type": "Pink Ticket",
            "provenance": "Verified data",
            "source": "Delhi Govt Free Travel Scheme for Women",
        }

    dist = max(0.1, distance_km)
    if is_ac:
        if dist <= 4.0:
            fare = 10
        elif dist <= 8.0:
            fare = 15
        elif dist <= 12.0:
            fare = 20
        else:
            fare = 25
    else:
        if dist <= 4.0:
            fare = 5
        elif dist <= 10.0:
            fare = 10
        else:
            fare = 15

    return {
        "fare": fare,
        "currency": "INR",
        "distance_km": round(dist, 2),
        "ticket_type": "AC Express" if is_ac else "Non-AC Standard",
        "provenance": "Verified data",
        "source": "Delhi Govt Transport Department Gazetted Bus Tariff",
    }
