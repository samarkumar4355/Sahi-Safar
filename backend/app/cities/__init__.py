from typing import Dict, List, Optional
from backend.app.cities.base import CityAdapter
from backend.app.cities.delhi_ncr import DelhiNCRAdapter
from backend.app.cities.mumbai_stub import MumbaiAdapter
from backend.app.cities.pune_stub import PuneAdapter

_REGISTRY: Dict[str, CityAdapter] = {
    "delhi": DelhiNCRAdapter(),
    "delhi_ncr": DelhiNCRAdapter(),
    "mumbai": MumbaiAdapter(),
    "pune": PuneAdapter(),
}


def get_city_adapter(city_id: str = "delhi_ncr") -> CityAdapter:
    normalized = city_id.lower().replace("-", "_").strip()
    if normalized in _REGISTRY:
        return _REGISTRY[normalized]
    # Default to Delhi-NCR
    return _REGISTRY["delhi_ncr"]


def list_supported_cities() -> List[Dict[str, str]]:
    return [
        {"id": "delhi_ncr", "name": "Delhi-NCR", "status": "active"},
        {"id": "mumbai", "name": "Mumbai (MMR)", "status": "stub"},
        {"id": "pune", "name": "Pune", "status": "stub"},
    ]
