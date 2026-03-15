export const runtime = "nodejs";

export async function POST(req: Request) {
  const { apiKey } = await req.json();

  if (!apiKey || typeof apiKey !== "string") {
    return Response.json(
      { valid: false, error: "API key is required" },
      { status: 400 }
    );
  }

  if (!apiKey.startsWith("sk-tinyfish-")) {
    return Response.json(
      { valid: false, error: "Invalid API key format. Keys start with sk-tinyfish-" },
      { status: 400 }
    );
  }

  // Validate by making a lightweight request to TinyFish
  // Using a simple test that won't consume many steps
  try {
    const response = await fetch("https://agent.tinyfish.ai/v1/automation/run-sse", {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: "https://example.com",
        goal: "Return the page title as JSON: {\"title\": \"...\"}",
        browser_profile: "lite",
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 401 || response.status === 403) {
      return Response.json(
        { valid: false, error: "Invalid or expired API key" },
        { status: 200 }
      );
    }

    if (response.ok) {
      // Abort the stream since we just wanted to validate
      response.body?.cancel();
      return Response.json({ valid: true }, { status: 200 });
    }

    return Response.json(
      { valid: false, error: `Unexpected response: ${response.status}` },
      { status: 200 }
    );
  } catch {
    return Response.json(
      { valid: false, error: "Could not reach TinyFish API" },
      { status: 200 }
    );
  }
}
