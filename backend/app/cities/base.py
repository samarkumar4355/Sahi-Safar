from abc import ABC, abstractmethod
from typing import List, Dict, Any, Tuple, Optional


class CityAdapter(ABC):
    """Abstract base class for City Intelligence Layer.
    Enables Sahi Safar to scale cleanly pan-India (Delhi-NCR, Mumbai, Pune, Bengaluru, etc.).
    """

    @property
    @abstractmethod
    def city_id(self) -> str:
        """Unique lowercase identifier, e.g. 'delhi_ncr'"""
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
        """List of supported transport modes in this city"""
        pass

    @abstractmethod
    def calculate_auto_fare(self, distance_km: float) -> Dict[str, Any]:
        """Calculate official metered auto-rickshaw fare estimate with documented formula"""
        pass

    @abstractmethod
    def calculate_erickshaw_fare(self, distance_km: float) -> Dict[str, Any]:
        """Calculate shared last-mile e-rickshaw fare estimate"""
        pass

    @abstractmethod
    def get_local_tips(self, origin: str, destination: str) -> List[str]:
        """Provide street-smart local tips (interchange navigation, station gates, local etiquette)"""
        pass

    @abstractmethod
    def get_provenance_meta(self) -> Dict[str, str]:
        """Metadata about official data sources and gazette notifications"""
        pass
