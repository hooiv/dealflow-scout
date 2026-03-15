const TINYFISH_API_URL = "https://agent.tinyfish.ai/v1/automation/run-sse";

export interface TinyFishRequest {
  url: string;
  goal: string;
  browser_profile?: "lite" | "stealth";
  proxy_config?: { enabled: boolean; country_code?: string };
}

export interface TinyFishEvent {
  type: "STARTED" | "STREAMING_URL" | "PROGRESS" | "COMPLETE" | "HEARTBEAT";
  runId?: string;
  timestamp?: string;
  streamingUrl?: string;
  purpose?: string;
  status?: "COMPLETED" | "FAILED" | "CANCELLED";
  resultJson?: Record<string, unknown>;
  error?: string;
}

export async function* streamTinyFish(
  config: TinyFishRequest,
  apiKey: string,
  signal?: AbortSignal
): AsyncGenerator<TinyFishEvent> {
  const response = await fetch(TINYFISH_API_URL, {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(config),
    signal,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown error");
    throw new Error(`TinyFish API error ${response.status}: ${errText}`);
  }

  if (!response.body) {
    throw new Error("No response body from TinyFish API");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const event: TinyFishEvent = JSON.parse(line.slice(6));
            yield event;
          } catch {
            // Skip malformed lines
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
