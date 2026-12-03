import json
import httpx
from typing import List, Dict, Any, Optional, AsyncGenerator
from backend.app.llm.base import BaseLLMAdapter, LLMMessage, LLMResponse


class OpenAICompatibleAdapter(BaseLLMAdapter):
    """Adapter for DigitalOcean Gradient serverless inference or any OpenAI-compatible Gemma 4 endpoint."""

    def __init__(self, base_url: str, api_key: str, default_model: str = "gemma-4-31b-it"):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.default_model = default_model

    def _convert_messages(self, messages: List[LLMMessage], system_instruction: Optional[str]) -> List[Dict[str, Any]]:
        openai_msgs = []
        if system_instruction:
            openai_msgs.append({"role": "system", "content": system_instruction})

        for msg in messages:
            m_role = "assistant" if msg.role in ["model", "assistant"] else msg.role

            # Handle multimodal image if present
            if msg.image_base64:
                openai_msgs.append({
                    "role": m_role,
                    "content": [
                        {"type": "text", "text": msg.content or ""},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{msg.image_mime_type or 'image/jpeg'};base64,{msg.image_base64}"
                            }
                        }
                    ]
                })
            elif msg.tool_calls:
                formatted_tc = []
                for idx, tc in enumerate(msg.tool_calls):
                    formatted_tc.append({
                        "id": f"call_{idx}",
                        "type": "function",
                        "function": {
                            "name": tc["name"],
                            "arguments": json.dumps(tc.get("args", {}))
                        }
                    })
                openai_msgs.append({
                    "role": "assistant",
                    "content": msg.content or "",
                    "tool_calls": formatted_tc
                })
            elif msg.role == "tool":
                openai_msgs.append({
                    "role": "tool",
                    "content": msg.content or "",
                    "tool_call_id": msg.tool_call_id or "call_0"
                })
            else:
                openai_msgs.append({
                    "role": m_role,
                    "content": msg.content or ""
                })

        return openai_msgs

    def _convert_tools(self, tools: Optional[List[Dict[str, Any]]]) -> Optional[List[Dict[str, Any]]]:
        if not tools:
            return None
        formatted = []
        for t in tools:
            # If wrapped in functionDeclarations
            if "functionDeclarations" in t:
                for dec in t["functionDeclarations"]:
                    formatted.append({
                        "type": "function",
                        "function": {
                            "name": dec["name"],
                            "description": dec.get("description", ""),
                            "parameters": dec.get("parameters", {})
                        }
                    })
            else:
                formatted.append({
                    "type": "function",
                    "function": {
                        "name": t["name"],
                        "description": t.get("description", ""),
                        "parameters": t.get("parameters", {})
                    }
                })
        return formatted

    async def generate(
        self,
        messages: List[LLMMessage],
        system_instruction: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        model_override: Optional[str] = None,
    ) -> LLMResponse:
        model = model_override or self.default_model
        url = f"{self.base_url}/chat/completions"

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        body: Dict[str, Any] = {
            "model": model,
            "messages": self._convert_messages(messages, system_instruction),
            "temperature": temperature,
        }

        converted_tools = self._convert_tools(tools)
        if converted_tools:
            body["tools"] = converted_tools

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, headers=headers, json=body)
            resp.raise_for_status()
            data = resp.json()

        choice = data["choices"][0]
        msg = choice.get("message", {})

        tool_calls = None
        if "tool_calls" in msg and msg["tool_calls"]:
            tool_calls = []
            for tc in msg["tool_calls"]:
                func = tc.get("function", {})
                args_str = func.get("arguments", "{}")
                try:
                    args = json.loads(args_str)
                except Exception:
                    args = {}
                tool_calls.append({"name": func.get("name"), "args": args})

        return LLMResponse(
            text=msg.get("content"),
            tool_calls=tool_calls,
            model_used=model,
            finish_reason=choice.get("finish_reason")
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
        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        body: Dict[str, Any] = {
            "model": model,
            "messages": self._convert_messages(messages, system_instruction),
            "temperature": temperature,
            "stream": True,
        }
        converted_tools = self._convert_tools(tools)
        if converted_tools:
            body["tools"] = converted_tools

        async with httpx.AsyncClient(timeout=45.0) as client:
            async with client.stream("POST", url, headers=headers, json=body) as stream_resp:
                stream_resp.raise_for_status()
                async for line in stream_resp.aiter_lines():
                    line = line.strip()
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:].strip()
                    if data_str == "[DONE]":
                        break
                    try:
                        chunk = json.loads(data_str)
                        delta = chunk["choices"][0].get("delta", {})
                        if "content" in delta and delta["content"]:
                            yield {"type": "text", "content": delta["content"]}
                    except Exception:
                        pass
