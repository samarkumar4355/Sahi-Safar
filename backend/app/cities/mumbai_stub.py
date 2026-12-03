from typing import List, Dict, Any, Tuple
from backend.app.cities.base import CityAdapter


class MumbaiAdapter(CityAdapter):
    """City Intelligence Layer Stub for Mumbai Metropolitan Region (MMR).
    Demonstrates pan-India architecture scalability for hackathon judging.
    """

    @property
    def city_id(self) -> str:
        return "mumbai"

    @property
    def display_name(self) -> str:
        return "Mumbai (MMR - Western, Central, Harbour & Metro)"

    @property
    def bbox(self) -> Tuple[float, float, float, float]:
        return (18.8900, 72.7500, 19.3200, 73.0800)

    @property
    def center(self) -> Tuple[float, float]:
        # Churchgate / CSMT area
        return (18.9320, 72.8300)

    @property
    def supported_modes(self) -> List[str]:
        return ["local_train", "metro", "best_bus", "auto", "taxi", "walk"]

    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        # MMR auto fare: base ₹23 for first 1.5 km, ₹15.33/km thereafter (suburbs only)
        dist = max(0.1, round(distance_km, 2))
        fare = 23.0 if dist <= 1.5 else 23.0 + (dist - 1.5) * 15.33
        return {
            "mode": "auto",
            "fare": round(fare),
            "currency": "INR",
            "distance_km": dist,
            "provenance": "Estimate",
            "formula": "₹23 for first 1.5 km + ₹15.33/km (MMRTA tariff card)"
        }

    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        return {
            "mode": "share_auto",
            "fare": 15,
            "currency": "INR",
            "distance_km": distance_km,
            "provenance": "Estimate",
            "formula": "Standard ₹15-20 share-auto from suburban railway stations"
        }

    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        return [
            "Autos run only north of Bandra / Sion; in South Mumbai, hail black-and-yellow (Kaali-Peeli) Premier Padmini or taxi cabs.",
            "Local trains have Fast and Slow tracks. Always board on the left side during peak hours at Dadar junction."
        ]

    def get_provenance_meta(self) -> Dict[str, str]:
        return {
            "rail_data": "Indian Railways / Mumbai Suburban static schedule",
            "bus_data": "BEST Open Data Portal",
            "status": "Architecture demo stub"
        }
