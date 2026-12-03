from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text content")


class UserPreferences(BaseModel):
    preference: Optional[str] = Field(default="balanced", description="'cheapest', 'fastest', 'less_walking', 'balanced'")
    max_budget_inr: Optional[int] = Field(default=None, description="Max budget ceiling in Rupees")
    max_walk_m: Optional[int] = Field(default=None, description="Max walking metres")
    language: Optional[str] = Field(default="Hinglish", description="'English', 'Hindi', or 'Hinglish'")


class ChatRequest(BaseModel):
    query: str = Field(..., max_length=1000, description="User travel voice or text query")
    history: Optional[List[ChatMessage]] = Field(default_factory=list, description="Recent conversation turns")
    preferences: Optional[UserPreferences] = Field(default=None, description="Client-side preferences from localStorage")
