# Adding Your City to Sahi Safar: The City Intelligence Layer Guide

Sahi Safar is designed to scale across India — from Delhi-NCR, Mumbai, and Pune to Bengaluru, Kolkata, Chennai, and Hyderabad.

Our **City Intelligence Layer** decouples city-specific transit rules, geocoding biases, local slang, and fare tariffs from the core Gemma 4 agent loop.

---

## 1. The `CityAdapter` Interface

Every city implements the abstract `CityAdapter` class defined in `backend/app/cities/base.py`:

```python
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Tuple

class CityAdapter(ABC):
    @property
    @abstractmethod
    def city_id(self) -> str:
        """Unique lowercase identifier, e.g. 'bengaluru'"""
        pass

    @property
    @abstractmethod
    def display_name(self) -> str:
        """Human-readable city name"""
        pass

    @property
    @abstractmethod
    def bbox(self) -> Tuple[float, float, float, float]:
        """(min_lat, min_lon, max_lat, max_lon) for geocoding bias"""
        pass

    @property
    @abstractmethod
    def center(self) -> Tuple[float, float]:
        """(lat, lon) default city center"""
        pass

    @property
    @abstractmethod
    def supported_modes(self) -> List[str]:
        """e.g. ['metro', 'bmtc_bus', 'auto', 'walk']"""
        pass

    @abstractmethod
    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        """Calculate metered auto fare based on state RTO notification"""
        pass

    @abstractmethod
    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        """Shared last-mile fare rules"""
        pass

    @abstractmethod
    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        """Street-smart tips (interchange hints, gate numbers, local etiquette)"""
        pass

    @abstractmethod
    def get_provenance_meta(self) -> Dict[str, str]:
        """Official data source attribution"""
        pass
```

---

## 2. Step-by-Step Tutorial: Adding Bengaluru (Namma Metro + BMTC)

### Step 1: Create `backend/app/cities/bengaluru.py`
```python
from typing import List, Dict, Any, Tuple
from backend.app.cities.base import CityAdapter

class BengaluruAdapter(CityAdapter):
    @property
    def city_id(self) -> str:
        return "bengaluru"

    @property
    def display_name(self) -> str:
        return "Bengaluru (Namma Metro & BMTC)"

    @property
    def bbox(self) -> Tuple[float, float, float, float]:
        return (12.8000, 77.4500, 13.1500, 77.7800)

    @property
    def center(self) -> Tuple[float, float]:
        return (12.9716, 77.5946) # Majestic / Vidhana Soudha

    @property
    def supported_modes(self) -> List[str]:
        return ["metro", "bmtc_bus", "auto", "walk"]

    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        # Karnataka Transport Dept notification: ₹30 first 2km, ₹15/km after
        dist = max(0.1, distance_km)
        fare = 30.0 if dist <= 2.0 else 30.0 + (dist - 2.0) * 15.0
        return {
            "mode": "auto",
            "fare": round(fare),
            "currency": "INR",
            "distance_km": dist,
            "provenance": "Estimate",
            "formula": "₹30 for first 2 km + ₹15/km (Karnataka RTO rate card)"
        }

    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        return {
            "mode": "share_auto",
            "fare": 20,
            "currency": "INR",
            "distance_km": distance_km,
            "provenance": "Estimate",
            "formula": "Standard shared auto fare from metro stations"
        }

    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        return [
            "Nadaprabhu Kempegowda Station (Majestic) is the central interchange between Purple and Green lines.",
            "BMTC operates Vajra air-conditioned Volvo buses connecting Kempegowda International Airport and IT corridors."
        ]

    def get_provenance_meta(self) -> Dict[str, str]:
        return {
            "metro_data": "BMRCL Open Transit Data",
            "bus_data": "BMTC Static GTFS",
            "provenance": "Verified data"
        }
```

### Step 2: Register in `backend/app/cities/__init__.py`
```python
from backend.app.cities.bengaluru import BengaluruAdapter

_REGISTRY["bengaluru"] = BengaluruAdapter()
```

### Step 3: Add GTFS Data & Run Tests
Add your city's static GTFS files under `backend/data/` and run:
```bash
make test
```
Your city is now live in Sahi Safar!
