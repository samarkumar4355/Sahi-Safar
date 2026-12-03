from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional, AsyncGenerator
from pydantic import BaseModel


class LLMMessage(BaseModel):
    role: str  # "user", "model" / "assistant", "system", "tool"
    content: Optional[str] = None
    tool_calls: Optional[List[Dict[str, Any]]] = None
    tool_call_id: Optional[str] = None
    name: Optional[str] = None
    image_base64: Optional[str] = None
    image_mime_type: Optional[str] = "image/jpeg"


class LLMResponse(BaseModel):
    text: Optional[str] = None
    tool_calls: Optional[List[Dict[str, Any]]] = None
    model_used: str
    finish_reason: Optional[str] = None


class BaseLLMAdapter(ABC):
    """Abstract interface for Gemma 4 provider adapters."""

    @abstractmethod
    async def generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> LLMResponse:
        """Single generation turn."""
        pass

    @abstractmethod
    async def stream_generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """Streaming generation yield chunks (text or tool call)."""
        pass
