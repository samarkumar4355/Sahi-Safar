import json
import logging
from typing import List, Dict, Any, Optional, AsyncGenerator

from backend.app.agent.prompts import SAATHI_SYSTEM_PROMPT
from backend.app.agent.tools import TOOL_DECLARATIONS, execute_tool
from backend.app.llm.base import LLMMessage
from backend.app.llm.client import llm_client

logger = logging.getLogger("sahi_safar.agent")

MAX_ITERATIONS = 6


class AgentResult:
    def __init__(self):
        self.final_text: str = ""
        self.journey_data: Optional[Dict[str, Any]] = None
        self.tool_calls_executed: List[Dict[str, Any]] = []
        self.model_used: str = ""


async def run_agent_loop(
    user_query: str,
    history: Optional[List[Dict[str, str]]] = None,
    user_prefs: Optional[Dict[str, Any]] = None,
) -> AsyncGenerator[Dict[str, Any], None]:
    """Autonomous agent loop with max 6 iterations.
    Yields Server-Sent Events (status, tokens, structured journey data).
    """
    messages: List[LLMMessage] = []

    # Build context from previous conversation history (for follow-ups like 'Isse bhi sasta?')
    if history:
        for turn in history[-4:]:  # last 2 turns
            role = turn.get("role", "user")
            content = turn.get("content", "")
            messages.append(LLMMessage(role=role, content=content))

    # Incorporate user preferences from local storage if available
    prefs_context = ""
    if user_prefs:
        pref_items = []
        if user_prefs.get("preference"):
            pref_items.append(f"Preference: {user_prefs['preference']}")
        if user_prefs.get("max_budget_inr"):
            pref_items.append(f"Budget ceiling: ₹{user_prefs['max_budget_inr']}")
        if user_prefs.get("language"):
            pref_items.append(f"Preferred language: {user_prefs['language']}")
        if pref_items:
            prefs_context = f" [User client preferences: {', '.join(pref_items)}]"

    # Append current user prompt wrapped safely
    messages.append(LLMMessage(
        role="user",
        content=f"<user_query>{user_query}{prefs_context}</user_query>"
    ))

    yield {
        "event": "status",
        "data": {"step": "understanding", "message": "Saathi is understanding your travel request..."}
    }

    captured_journey_data: Optional[Dict[str, Any]] = None
    tools_executed: List[Dict[str, Any]] = []

    for iteration in range(MAX_ITERATIONS):
        logger.info(f"Agent Loop iteration {iteration + 1}/{MAX_ITERATIONS}")

        try:
            resp = await llm_client.generate_with_fallback(
                messages=messages,
                system_instruction=SAATHI_SYSTEM_PROMPT,
                tools=TOOL_DECLARATIONS,
                temperature=0.3
            )
        except Exception as e:
            logger.error(f"Error during LLM call: {e}")
            yield {
                "event": "error",
                "data": {"message": f"Trouble connecting to Gemma: {str(e)}"}
            }
            return

        # Case 1: Gemma calls a tool
        if resp.tool_calls:
            for tc in resp.tool_calls:
                tool_name = tc.get("name")
                tool_args = tc.get("args", {})

                # Human-friendly progress messages for the live UI ticker
                friendly_msgs = {
                    "geocode_place": f"Locating '{tool_args.get('query', 'landmark')}' on Delhi map...",
                    "plan_journey": f"Calculating transit options from {tool_args.get('origin')} to {tool_args.get('destination')}...",
                    "get_metro_fare": f"Checking official DMRC fare between stations...",
                    "nearby_places": "Scanning nearby safe transit hubs and exits...",
                    "walking_route": "Calculating foot concourse distance...",
                    "get_ride_deeplinks": "Preparing official ride app links..."
                }
                status_msg = friendly_msgs.get(tool_name, f"Running {tool_name}...")

                yield {
                    "event": "tool_call",
                    "data": {
                        "tool": tool_name,
                        "args": tool_args,
                        "status": status_msg
                    }
                }

                # Record execution
                if tool_name == "plan_journey" and user_prefs and "language" in user_prefs:
                    if "language" not in tool_args or not tool_args["language"]:
                        tool_args["language"] = user_prefs["language"]

                tool_output = execute_tool(tool_name, tool_args)
                tools_executed.append({
                    "tool": tool_name,
                    "args": tool_args,
                    "output": tool_output
                })

                if tool_name == "plan_journey" and "options" in tool_output:
                    captured_journey_data = tool_output

                # Append assistant tool call to message history
                messages.append(LLMMessage(
                    role="model",
                    tool_calls=[tc]
                ))
                # Append tool result
                messages.append(LLMMessage(
                    role="tool",
                    name=tool_name,
                    content=json.dumps(tool_output)
                ))

            # Loop back so Gemma can review tool results
            continue

        # Case 2: Gemma provides the final grounded response
        if resp.text:
            # Clean text for speech synthesis: convert ₹ to rupees, strip asterisks
            spoken_clean = resp.text.replace("₹", "").replace("  ", " ")
            # Ensure 'rupees' is mentioned for any price
            spoken_clean = resp.text.replace("₹", " rupees ")

            # If journey was planned, stream structured data event first
            if captured_journey_data:
                yield {
                    "event": "journey_options",
                    "data": captured_journey_data
                }

            # Stream spoken text tokens
            yield {
                "event": "final_text",
                "data": {
                    "text": spoken_clean.strip(),
                    "model_used": resp.model_used,
                    "tools_count": len(tools_executed)
                }
            }
            break

    # Send completion
    yield {
        "event": "done",
        "data": {
            "status": "complete",
            "tools_executed": [t["tool"] for t in tools_executed]
        }
    }
