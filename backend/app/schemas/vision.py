from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class VisionRequest(BaseModel):
    image_base64: str = Field(..., description="Base64 encoded image data (JPEG/PNG/WebP)")
    mime_type: Optional[str] = Field(default="image/jpeg", description="MIME type of the image")
    user_context: Optional[str] = Field(default=None, description="Optional user question, e.g. 'Does this bus go to Nehru Place?'")


class GTFSVerification(BaseModel):
    is_verified: bool
    matched_type: str  # "bus_route", "metro_station", "landmark", "unknown"
    matched_name: str
    official_details: Dict[str, Any]
    provenance: str = "Verified data (Delhi Open Transit Data GTFS)"


class VisionResponse(BaseModel):
    gemma_extracted_text: str
    detected_entities: List[str]
    verification: GTFSVerification
    saathi_explanation: str
