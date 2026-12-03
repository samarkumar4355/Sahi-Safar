from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class PlanRequest(BaseModel):
    origin: str = Field(..., description="Origin location in Delhi-NCR")
    destination: str = Field(..., description="Destination location in Delhi-NCR")
    preference: str = Field(default="balanced", description="'cheapest', 'fastest', 'less_walking', 'balanced'")
    language: Optional[str] = Field(default="Hinglish", description="'English', 'Hindi', or 'Hinglish'")
    max_budget_inr: Optional[int] = None
    max_minutes: Optional[int] = None
    max_walk_m: Optional[int] = None


class SuggestRequest(BaseModel):
    q: str = Field(..., min_length=1, max_length=100)
