import json
import httpx
from typing import List, Dict, Any, Optional, AsyncGenerator
from backend.app.llm.base import BaseLLMAdapter, LLMMessage, LLMResponse

BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"


class GoogleAIStudioAdapter(BaseLLMAdapter):
    """Native Google AI Studio adapter for Gemma 4 models (e.g. gemma-4-31b-it, gemma-4-26b-a4b-it).
    Uses official REST endpoints with native function calling, system instructions, and streaming.
    """

    def __init__(self, api_key: str, default_model: str = "gemma-4-31b-it"):
        self.api_key = api_key
        self.default_model = default_model

    def _convert_messages(self, messages: List[LLMMessage]) -> List[Dict[str, Any]]:
        contents = []
        for msg in messages:
            parts = []

            # Add image if provided
            if msg.image_base64:
                parts.append({
                    "inlineData": {
                        "mimeType": msg.image_mime_type or "image/jpeg",
                        "data": msg.image_base64
                    }
                })

            # Add text content
            if msg.content:
                parts.append({"text": msg.content})

            # Add function call if assistant called a tool
            if msg.tool_calls:
                for tc in msg.tool_calls:
                    parts.append({
                        "functionCall": {
                            "name": tc.get("name"),
                            "args": tc.get("args", {})
                        }
                    })

            # Check role conversion
            if msg.role == "tool":
                # In Gemini API v1beta, tool output is role 'function' with functionResponse part
                contents.append({
                    "role": "function",
                    "parts": [{
                        "functionResponse": {
                            "name": msg.name or "tool_result",
                            "response": {"output": msg.content}
                        }
                    }]
                })
            elif msg.role in ["model", "assistant"]:
                contents.append({"role": "model", "parts": parts})
            else:
                contents.append({"role": "user", "parts": parts})

        return contents

    def _convert_tools(self, tools: Optional[List[Dict[str, Any]]]) -> Optional[List[Dict[str, Any]]]:
        if not tools:
            return None
        # Format tools as functionDeclarations
        declarations = []
        for t in tools:
            # If already wrapped
            if "functionDeclarations" in t:
                return tools
            declarations.append({
                "name": t.get("name"),
                "description": t.get("description", ""),
                "parameters": t.get("parameters", {})
            })
        return [{"functionDeclarations": declarations}]

    async def generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> LLMResponse:
        model = model_override or self.default_model
        url = f"{BASE_URL}/{model}:generateContent?key={self.api_key}"

        body: Dict[str, Any] = {
            "contents": self._convert_messages(messages),
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 2048,
            }
        }

        if system_instruction:
            body["systemInstruction"] = {
                "parts": [{"text": system_instruction}]
            }

        converted_tools = self._convert_tools(tools)
        if converted_tools:
            body["tools"] = converted_tools

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=body)
            resp.raise_for_status()
            data = resp.json()

        candidates = data.get("candidates", [])
        if not candidates:
            return LLMResponse(text="", model_used=model, finish_reason="EMPTY")

        first_cand = candidates[0]
        content_parts = first_cand.get("content", {}).get("parts", [])
        text_out = []
        tool_calls = []

        for p in content_parts:
            if "text" in p:
                text_out.append(p["text"])
            if "functionCall" in p:
                tool_calls.append({
                    "name": p["functionCall"].get("name"),
                    "args": p["functionCall"].get("args", {})
                })

        return LLMResponse(
            text="".join(text_out) if text_out else None,
            tool_calls=tool_calls if tool_calls else None,
            model_used=model,
            finish_reason=first_cand.get("finishReason")
        )

    async def stream_generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        model = model_override or self.default_model
        url = f"{BASE_URL}/{model}:streamGenerateContent?key={self.api_key}&alt=sse"

        body: Dict[str, Any] = {
            "contents": self._convert_messages(messages),
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 2048,
            }
        }
        if system_instruction:
            body["systemInstruction"] = {"parts": [{"text": system_instruction}]}
        converted_tools = self._convert_tools(tools)
        if converted_tools:
            body["tools"] = converted_tools

        async with httpx.AsyncClient(timeout=45.0) as client:
            async with client.stream("POST", url, json=body) as stream_resp:
                stream_resp.raise_for_status()
                async for line in stream_resp.aiter_lines():
                    line = line.strip()
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:].strip()
                    if data_str == "[DONE]":
                        break
                    try:
                        chunk_json = json.loads(data_str)
                        cands = chunk_json.get("candidates", [])
                        if not cands:
                            continue
                        parts = cands[0].get("content", {}).get("parts", [])
                        for p in parts:
                            if "text" in p:
                                yield {"type": "text", "content": p["text"]}
                            if "functionCall" in p:
                                yield {
                                    "type": "tool_call",
                                    "name": p["functionCall"].get("name"),
                                    "args": p["functionCall"].get("args", {})
                                }
                    except Exception:
                        pass
