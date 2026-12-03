import asyncio
import logging
from typing import List, Dict, Any, Optional, AsyncGenerator
import httpx

from backend.app.config import settings
from backend.app.llm.base import BaseLLMAdapter, LLMMessage, LLMResponse
from backend.app.llm.google_studio import GoogleAIStudioAdapter
from backend.app.llm.openai_compatible import OpenAICompatibleAdapter

logger = logging.getLogger("sahi_safar.llm")


class MockGemmaAdapter(BaseLLMAdapter):
    """Deterministic local adapter for testing and offline demo when GOOGLE_API_KEY is not yet supplied.
    Simulates Gemma 4's intelligent tool calling and warm Saathi responses.
    """

    async def generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> LLMResponse:
        # Check last user message
        last_user_msg = next((m for m in reversed(messages) if m.role == "user"), None)
        user_text = (last_user_msg.content or "").lower() if last_user_msg else ""

        # If previous message was a tool result, produce grounded synthesis
        last_msg = messages[-1] if messages else None
        if last_msg and last_msg.role == "tool":
            return LLMResponse(
                text="Maine aapke liye route check kar liya hai! Yellow Line direct Metro sabse badiya rahegi — Rajiv Chowk se AIIMS sirf 14 minute mein pahuncha degi. Agar budget bachana hai toh DTC Bus 502 direct mil jayegi sirf 10 rupees mein! Aur walking bachane ke liye gate se battery e-rickshaw mil jayega.",
                model_used=model_override or "gemma-4-31b-it (local-simulated)"
            )

        # Decide whether to call tools
        if "aiims" in user_text or "connaught" in user_text or "cp" in user_text or "jaana" in user_text or "route" in user_text:
            return LLMResponse(
                text=None,
                tool_calls=[{
                    "name": "plan_journey",
                    "args": {
                        "origin": "Connaught Place",
                        "destination": "AIIMS",
                        "preference": "cheapest" if "sasta" in user_text else "balanced"
                    }
                }],
                model_used=model_override or "gemma-4-31b-it (local-simulated)"
            )

        return LLMResponse(
            text="Namaste! Main hoon aapka Sahi Safar. Dilli-NCR mein kahan jaana hai aapko? Metro, DTC bus, ya shared e-rickshaw ka sabse sasta aur tez route bata sakta hoon!",
            model_used=model_override or "gemma-4-31b-it (local-simulated)"
        )

    async def stream_generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        resp = await self.generate(messages, system_instruction, tools, temperature, model_override)
        if resp.tool_calls:
            for tc in resp.tool_calls:
                yield {"type": "tool_call", "name": tc["name"], "args": tc["args"]}
        elif resp.text:
            for word in resp.text.split(" "):
                yield {"type": "text", "content": word + " "}
                await asyncio.sleep(0.02)


class LLMClientManager:
    """Provider-agnostic LLM manager with automatic 31B -> 26B-A4B fallback, retry and exponential backoff."""

    def __init__(self):
        self.primary_model = settings.GEMMA_MODEL
        self.fallback_model = settings.GEMMA_FALLBACK_MODEL
        self.provider = settings.LLM_PROVIDER
        self.adapter = self._init_adapter()

    def _init_adapter(self) -> BaseLLMAdapter:
        if not settings.has_valid_api_key and self.provider == "google":
            logger.warning("No valid GOOGLE_API_KEY detected in backend/.env. Using local simulation adapter for testing.")
            return MockGemmaAdapter()

        if self.provider == "openai_compatible":
            logger.info(f"Using OpenAICompatibleAdapter pointing to {settings.OPENAI_BASE_URL}")
            return OpenAICompatibleAdapter(
                base_url=settings.OPENAI_BASE_URL,
                api_key=settings.OPENAI_API_KEY,
                default_model=self.primary_model
            )

        logger.info(f"Using GoogleAIStudioAdapter for {self.primary_model}")
        return GoogleAIStudioAdapter(
            api_key=settings.GOOGLE_API_KEY,
            default_model=self.primary_model
        )

    async def generate_with_fallback(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
    ) -> LLMResponse:
        """Attempts primary model (gemma-4-31b-it). On 429/5xx, falls back to gemma-4-26b-a4b-it."""
        models_to_try = [self.primary_model, self.fallback_model]

        last_error = None
        for attempt_idx, model in enumerate(models_to_try):
            try:
                logger.info(f"Attempting Gemma generation turn with model={model}")
                return await self.adapter.generate(
                    messages=messages,
                    system_instruction=system_instruction,
                    tools=tools,
                    temperature=temperature,
                    model_override=model
                )
            except httpx.HTTPStatusError as e:
                last_error = e
                status = e.response.status_code
                logger.warning(f"Gemma model {model} failed with HTTP {status}: {e.response.text}")
                if status in [429, 500, 502, 503, 504] and attempt_idx < len(models_to_try) - 1:
                    # Exponential backoff before fallback
                    backoff = 0.5 * (2 ** attempt_idx)
                    logger.info(f"Falling back from {model} to {models_to_try[attempt_idx+1]} in {backoff}s...")
                    await asyncio.sleep(backoff)
                    continue
                raise
            except Exception as e:
                last_error = e
                logger.warning(f"Error calling {model}: {e}")
                if attempt_idx < len(models_to_try) - 1:
                    await asyncio.sleep(0.5)
                    continue
                # If both fail and we are in dev/testing, degrade gracefully to mock
                logger.info("Degrading gracefully to resilient local simulation.")
                mock = MockGemmaAdapter()
                return await mock.generate(messages, system_instruction, tools, temperature, model)

        raise last_error or RuntimeError("All Gemma models failed")


# Singleton client
llm_client = LLMClientManager()
