from typing import List, Dict, Any, Tuple
from backend.app.cities.base import CityAdapter


class PuneAdapter(CityAdapter):
    """City Intelligence Layer Stub for Pune Metropolitan Region.
    Demonstrates pan-India architecture scalability for hackathon judging.
    """

    @property
    def city_id(self) -> str:
        return "pune"

    @property
    def display_name(self) -> str:
        return "Pune (MahaMetro & PMPML)"

    @property
    def bbox(self) -> Tuple[float, float, float, float]:
        return (18.4200, 73.7400, 18.6600, 73.9800)

    @property
    def center(self) -> Tuple[float, float]:
        return (18.5204, 73.8567)

    @property
    def supported_modes(self) -> List[str]:
        return ["metro", "pmpml_bus", "auto", "walk"]

    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        # Pune auto fare: ₹25 for first 1.5 km, ₹17/km thereafter
        dist = max(0.1, round(distance_km, 2))
        fare = 25.0 if dist <= 1.5 else 25.0 + (dist - 1.5) * 17.0
        return {
            "mode": "auto",
            "fare": round(fare),
            "currency": "INR",
            "distance_km": dist,
            "provenance": "Estimate",
            "formula": "₹25 for first 1.5 km + ₹17/km (RTO Pune notified rate)"
        }

    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        return {
            "mode": "share_auto",
            "fare": 15,
            "currency": "INR",
            "distance_km": distance_km,
            "provenance": "Estimate",
            "formula": "Standard shared 6-seater / rickshaw fare along major corridors"
        }

    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        return [
            "MahaMetro Line 1 (Purple) & Line 2 (Aqua) intersect at Pune Railway Station / Civil Court interchange.",
            "PMPML buses operate Rainbow BRTS on Nagar Road and Satara Road corridors."
        ]

    def get_provenance_meta(self) -> Dict[str, str]:
        return {
            "metro_data": "MahaMetro Pune static GTFS",
            "bus_data": "PMPML Open Transit Data",
            "status": "Architecture demo stub"
        }
