import pytest
import httpx
from unittest.mock import AsyncMock, patch
from backend.app.llm.client import LLMClientManager
from backend.app.llm.base import LLMMessage, LLMResponse


@pytest.mark.asyncio
async def test_llm_fallback_on_429():
    manager = LLMClientManager()

    # Create mock adapter where primary model raises 429 and fallback model succeeds
    mock_adapter = AsyncMock()

    async def side_effect(messages, system_instruction, tools, temperature, model_override):
        if model_override == manager.primary_model:
            req = httpx.Request("POST", "https://generativelanguage.googleapis.com")
            resp = httpx.Response(status_code=429, request=req, text="Rate limit exceeded")
            raise httpx.HTTPStatusError("Rate limited", request=req, response=resp)
        return LLMResponse(
            text="Recovered with fallback model",
            model_used=model_override,
            finish_reason="STOP"
        )

    mock_adapter.generate.side_effect = side_effect
    manager.adapter = mock_adapter

    result = await manager.generate_with_fallback(
        messages=[LLMMessage(role="user", content="Test fallback")]
    )

    assert result.model_used == manager.fallback_model
    assert "Recovered" in result.text
    assert mock_adapter.generate.call_count == 2
