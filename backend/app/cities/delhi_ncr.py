import math
from typing import List, Dict, Any, Tuple
from backend.app.cities.base import CityAdapter


class DelhiNCRAdapter(CityAdapter):
    """City Intelligence Layer for Delhi National Capital Region.
    Covers Delhi, Noida, Gurugram, Faridabad, and Ghaziabad.
    """

    @property
    def city_id(self) -> str:
        return "delhi_ncr"

    @property
    def display_name(self) -> str:
        return "Delhi-NCR (Delhi, Noida, Gurugram, Faridabad)"

    @property
    def bbox(self) -> Tuple[float, float, float, float]:
        # min_lat, min_lon, max_lat, max_lon
        return (28.3000, 76.8000, 28.9200, 77.5500)

    @property
    def center(self) -> Tuple[float, float]:
        # Connaught Place / Central Delhi
        return (28.6328, 77.2195)

    @property
    def supported_modes(self) -> List[str]:
        return ["metro", "bus", "auto", "erickshaw", "walk", "cab"]

    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        """Delhi Transport Dept Gazetted Notification:
        First 1.5 km: ₹30 (base meter down)
        Subsequent rate: ₹11.00 per km
        Night charge (23:00 to 05:00): +25%
        """
        dist = max(0.1, round(distance_km, 2))
        if dist <= 1.5:
            fare = 30.0
        else:
            fare = 30.0 + (dist - 1.5) * 11.0

        rounded_fare = round(fare)
        return {
            "mode": "auto",
            "fare": rounded_fare,
            "currency": "INR",
            "distance_km": dist,
            "provenance": "Estimate",
            "formula": "₹30 for first 1.5 km + ₹11/km (Delhi Govt Transport Dept rate card)",
            "disclaimer": "Heuristic estimate based on official meter rates. Drivers in NCR may negotiate fixed fares."
        }

    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        """Shared E-rickshaw standard Delhi-NCR pricing:
        0 - 1.5 km: ₹10 (standard shared hop from metro gates)
        1.5 - 3.0 km: ₹15 - ₹20
        > 3.0 km: Not typical for e-rickshaw (recommend auto/bus)
        """
        dist = max(0.1, round(distance_km, 2))
        if dist <= 1.8:
            fare = 10
        elif dist <= 3.2:
            fare = 15
        else:
            fare = 25

        return {
            "mode": "erickshaw",
            "fare": fare,
            "currency": "INR",
            "distance_km": dist,
            "provenance": "Estimate",
            "formula": "Flat ₹10-15 per seat for standard metro feeder radius",
            "disclaimer": "Standard shared last-mile rate outside metro gates."
        }

    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        tips = []
        orig_lower = origin.lower()
        dest_lower = destination.lower()

        # Rajiv Chowk (Connaught Place) tips
        if "connaught" in orig_lower or "rajiv chowk" in orig_lower:
            tips.append("At Rajiv Chowk, Gate 1 & 2 lead directly to Palika Bazaar & Radial Road 1. Yellow & Blue lines meet here on two underground levels.")
        if "connaught" in dest_lower or "rajiv chowk" in dest_lower:
            tips.append("Rajiv Chowk gets crowded between 5 PM and 8 PM. Keep to the left on the central interchange escalators.")

        # AIIMS tips
        if "aiims" in orig_lower or "aiims" in dest_lower:
            tips.append("AIIMS Metro has direct subway connectivity to AIIMS Hospital OPD and Safdarjung Hospital across the road.")
            tips.append("Battery e-rickshaws wait continuously outside AIIMS Gate 2 towards Kidwai Nagar for ₹10 flat.")

        # Kashmere Gate tips
        if "kashmere gate" in orig_lower or "kashmere gate" in dest_lower:
            tips.append("Kashmere Gate is India's largest triple-interchange (Red, Yellow, Violet). Follow floor color tracks for quick transfers.")

        # General Delhi Transit tips
        tips.append("Metro Smart Card or DMRC Momentum 2.0 app gives a 10% discount on all metro rides.")
        tips.append("Women travel 100% free on all Delhi Government (DTC and Cluster) buses via the official Pink Ticket.")

        return tips

    def get_provenance_meta(self) -> Dict[str, str]:
        return {
            "metro_data": "DMRC GTFS static schedule & fare table 2024-2026 (Verified data)",
            "bus_data": "Delhi Government Open Transit Data Portal (OTD) DTC GTFS (Verified data)",
            "fares": "Delhi Metro Rail Corporation Gazetted Tariff & Transport Department Notification",
            "routing": "Hybrid RAPTOR + OSRM Foot Profile with Delhi-NCR transit topology"
        }
