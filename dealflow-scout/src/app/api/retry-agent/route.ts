import { streamTinyFish } from "@/lib/tinyfish-client";
import { buildSources } from "@/lib/sources";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { companyName, website, sourceId } = body;

  if (!companyName || typeof companyName !== "string") {
    return Response.json({ error: "companyName is required" }, { status: 400 });
  }
  if (!sourceId || typeof sourceId !== "string") {
    return Response.json({ error: "sourceId is required" }, { status: 400 });
  }

  const headerKey = req.headers.get("x-tinyfish-key");
  const apiKey = headerKey || process.env.TINYFISH_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "No API key provided." },
      { status: 401 }
    );
  }

  const sources = buildSources(
    companyName as string,
    (website as string) || undefined
  );
  const source = sources.find((s) => s.id === sourceId);
  if (!source) {
    return Response.json({ error: `Unknown source: ${sourceId}` }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(event: string, data: unknown) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ event, ...data as object })}\n\n`)
        );
      }

      send("agent_start", { sourceId: source.id, name: source.name });

      try {
        for await (const event of streamTinyFish(
          {
            url: source.url,
            goal: source.goal,
            browser_profile: source.browserProfile,
            proxy_config: source.browserProfile === "stealth"
              ? { enabled: true, country_code: "US" }
              : undefined,
          },
          apiKey
        )) {
          switch (event.type) {
            case "STREAMING_URL":
              send("agent_streaming", {
                sourceId: source.id,
                streamingUrl: event.streamingUrl,
              });
              break;
            case "PROGRESS":
              send("agent_progress", {
                sourceId: source.id,
                progress: event.purpose,
              });
              break;
            case "COMPLETE":
              if (event.status === "COMPLETED" && event.resultJson) {
                send("agent_complete", {
                  sourceId: source.id,
                  result: event.resultJson,
                });
              } else {
                send("agent_error", {
                  sourceId: source.id,
                  error: event.error || `Agent finished with status: ${event.status}`,
                });
              }
              break;
          }
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error";
        send("agent_error", { sourceId: source.id, error: errorMessage });
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
