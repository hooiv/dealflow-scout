import { streamTinyFish } from "@/lib/tinyfish-client";
import { buildSources } from "@/lib/sources";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const { companyName, website, sourceId } = await req.json();

  if (!companyName || !sourceId) {
    return new Response(
      JSON.stringify({ error: "companyName and sourceId are required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const apiKey = process.env.TINYFISH_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "TINYFISH_API_KEY not configured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const sources = buildSources(companyName, website);
  const source = sources.find((s) => s.id === sourceId);

  if (!source) {
    return new Response(
      JSON.stringify({ error: `Source "${sourceId}" not found` }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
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
        send("agent_error", {
          sourceId: source.id,
          error: err instanceof Error ? err.message : "Retry failed",
        });
      }

      send("retry_complete", { sourceId: source.id });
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
