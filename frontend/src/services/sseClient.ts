import { JourneyData, UserPrefs } from '../types';

export interface SSECallbacks {
  onStatus?: (data: { step: string; message: string }) => void;
  onToolCall?: (data: { tool: string; args: any; status: string }) => void;
  onJourneyOptions?: (data: JourneyData) => void;
  onFinalText?: (data: { text: string; model_used: string; tools_count: number }) => void;
  onDone?: (data: { status: string; tools_executed: string[] }) => void;
  onError?: (err: Error) => void;
}

export async function streamChatWithSaathi(
  query: string,
  history: Array<{ role: string; content: string }>,
  prefs: UserPrefs,
  callbacks: SSECallbacks
): Promise<void> {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        history,
        preferences: {
          preference: prefs.preference,
          max_budget_inr: prefs.max_budget_inr,
          max_walk_m: prefs.max_walk_m,
          language: prefs.language,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    if (!response.body) {
      throw new Error('ReadableStream not supported by response');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';

      for (const block of blocks) {
        if (!block.trim()) continue;

        let eventType = 'message';
        let dataStr = '';

        const lines = block.split('\n');
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.substring(7).trim();
          } else if (line.startsWith('data: ')) {
            dataStr = line.substring(6).trim();
          }
        }

        if (!dataStr) continue;

        try {
          const parsed = JSON.parse(dataStr);
          if (eventType === 'status' && callbacks.onStatus) {
            callbacks.onStatus(parsed);
          } else if (eventType === 'tool_call' && callbacks.onToolCall) {
            callbacks.onToolCall(parsed);
          } else if (eventType === 'journey_options' && callbacks.onJourneyOptions) {
            callbacks.onJourneyOptions(parsed);
          } else if (eventType === 'final_text' && callbacks.onFinalText) {
            callbacks.onFinalText(parsed);
          } else if (eventType === 'done' && callbacks.onDone) {
            callbacks.onDone(parsed);
          } else if (eventType === 'error' && callbacks.onError) {
            callbacks.onError(new Error(parsed.message || 'Error from agent'));
          }
        } catch (e) {
          console.warn('Could not parse SSE payload:', dataStr);
        }
      }
    }
  } catch (err) {
    if (callbacks.onError) {
      callbacks.onError(err instanceof Error ? err : new Error(String(err)));
    }
  }
}
