import { streamTinyFish } from "@/lib/tinyfish-client";
import { buildSources } from "@/lib/sources";
import { AgentQueueService } from "@/lib/agent-queue";
import { CacheManager } from "@/lib/cache/cache-manager";
import { AuditRecorder } from "@/lib/audit/audit-recorder";
import { SignalAccuracyCalculator } from "@/lib/accuracy/signal-accuracy-calculator";
import { DataQualityAssessor } from "@/lib/quality/data-quality-assessor";
import { IMPROVEMENTS_CONFIG } from "@/config/improvements";
import type { AgentSource } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function sanitizeInput(input: string, maxLength: number): string {
  return input.trim().slice(0, maxLength).replace(/[<>]/g, "");
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { companyName, website, sourceIds } = body;

  if (!companyName || typeof companyName !== "string") {
    return Response.json({ error: "companyName is required" }, { status: 400 });
  }

  const sanitizedName = sanitizeInput(companyName as string, 100);
  if (sanitizedName.length < 1) {
    return Response.json({ error: "companyName too short" }, { status: 400 });
  }

  let sanitizedWebsite: string | undefined;
  if (website && typeof website === "string") {
    const trimmed = sanitizeInput(website as string, 500);
    if (trimmed && !isValidUrl(trimmed)) {
      return Response.json({ error: "Invalid website URL" }, { status: 400 });
    }
    sanitizedWebsite = trimmed || undefined;
  }

  // API key: prefer header (from onboarding flow), fallback to env var
  const headerKey = req.headers.get("x-tinyfish-key");
  const apiKey = headerKey || process.env.TINYFISH_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "No API key provided. Enter your key in the app or set TINYFISH_API_KEY in .env.local" },
      { status: 401 }
    );
  }

  let sources = buildSources(sanitizedName, sanitizedWebsite);

  // Filter sources if specific ones were requested
  if (Array.isArray(sourceIds) && sourceIds.length > 0) {
    const validIds = new Set(sourceIds.map((id: unknown) => String(id)));
    sources = sources.filter((s) => validIds.has(s.id));

    if (sources.length === 0) {
      return Response.json({ error: "At least one source must be selected" }, { status: 400 });
    }
  }

  // Initialize services
  const cacheManager = new CacheManager();
  const qualityAssessor = new DataQualityAssessor();
  const accuracyCalculator = new SignalAccuracyCalculator();
  const auditRecorder = new AuditRecorder();

  await cacheManager.initialize();
  await auditRecorder.initialize();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(event: string, data: unknown) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ event, ...data as object })}\n\n`)
        );
      }

      send("scout_start", {
        companyName: sanitizedName,
        totalSources: sources.length,
        sources: sources.map((s) => ({ id: s.id, name: s.name, icon: s.icon, category: s.category })),
      });

      // ========================================================================
      // ENTERPRISE IMPROVEMENT #2: RESULT CACHING WITH FRESHNESS
      // Check for cached results before running agents
      // ========================================================================

      let cachedResult = null;
      let cacheHit = false;

      if (IMPROVEMENTS_CONFIG.caching.enabled) {
        try {
          cachedResult = await cacheManager.get(sanitizedName, sanitizedWebsite);
          if (cachedResult) {
            cacheHit = true;
            send("cache_hit", {
              companyName: sanitizedName,
              freshness: cachedResult.freshness,
              cachedAt: cachedResult.cachedAt,
            });

            // Return cached results immediately
            send("analysis_start", {});
            const analysis = await generateAnalysis(
              sanitizedName,
              cachedResult.agentResults,
              sources,
              auditRecorder,
              accuracyCalculator,
              cachedResult.qualityScores
            );
            send("analysis_complete", { analysis });

            send("scout_complete", {
              companyName: sanitizedName,
              results: cachedResult.agentResults,
              analysis,
              fromCache: true,
              auditId: cachedResult.auditId,
            });

            controller.close();
            return;
          }
        } catch (err) {
          console.error("[Scout] Cache check error:", err);
          // Continue with fresh execution if cache fails
        }
      }

      // ========================================================================
      // ENTERPRISE IMPROVEMENT #1: AGENT THROTTLING WITH CIRCUIT BREAKER
      // Replace Promise.allSettled() with queue-based execution
      // ========================================================================

      let agentResults: Record<string, unknown> = {};
      const qualityScores: Record<string, unknown> = {};
      let auditId = "";

      try {

        // Initialize queue service with config
        const queueService = new AgentQueueService(
          IMPROVEMENTS_CONFIG.agentThrottling,
          // Callback: queue state change
          (item) => {
            send("queue_state_changed", {
              sourceId: item.sourceId,
              state: item.status,
              retries: item.retries,
              nextRetryAt: item.nextRetryAt,
            });
          },
          // Callback: circuit breaker trip
          (breaker) => {
            send("circuit_breaker_trip", {
              sourceId: breaker.sourceId,
              failureRate: breaker.failureCount / (breaker.failureCount + breaker.successCount) || 0,
              failureCount: breaker.failureCount,
              successCount: breaker.successCount,
              recoveryAttemptAt: Date.now() + IMPROVEMENTS_CONFIG.agentThrottling.circuitBreakerTimeout,
              state: breaker.state,
            });
          }
        );

        // Define agent executor function
        const agentExecutor = async (source: AgentSource, apiKey: string) => {
          return await runAgent(source, apiKey, send);
        };

        // Execute agents through queue (replaces Promise.allSettled)
        const results = await queueService.executeAgents(
          sources,
          apiKey,
          sanitizedName,
          sanitizedWebsite,
          agentExecutor
        );

        // Collect results and apply quality assessment
        for (const [sourceId, result] of results.entries()) {
          if (result !== null) {
            agentResults[sourceId] = result;

            // ========================================================================
            // ENTERPRISE IMPROVEMENT #5: DATA QUALITY SCORING
            // Assess quality for each agent result
            // ========================================================================

            if (IMPROVEMENTS_CONFIG.dataQuality.enabled) {
              try {
                const quality = await qualityAssessor.assessQuality(
                  sourceId,
                  result,
                  Date.now() // Assume just received
                );

                qualityScores[sourceId] = quality;

                // Emit quality assessment event
                send("agent_result_quality", {
                  sourceId,
                  quality: {
                    overall: quality.overall,
                    recommendation: quality.recommendation,
                    flags: quality.qualityFlags.length,
                  },
                });
              } catch (err) {
                console.error(`[Scout] Quality assessment error for ${sourceId}:`, err);
                qualityScores[sourceId] = {
                  overall: 100,
                  recommendation: "use_as_is",
                  qualityFlags: [],
                };
              }
            }
          }
        }

        // Start audit trail after collecting agent results
        auditId = auditRecorder.startAudit(sanitizedName, agentResults);
        send("audit_start", { auditId });

        // Log queue metrics for monitoring
        const metrics = queueService.getMetrics();
        console.log(`[Scout] Queue metrics:`, {
          totalQueued: metrics.totalQueued,
          totalExecuting: metrics.totalExecuting,
          averageWaitMs: metrics.averageQueueWaitMs,
          circuitBreakers: Object.fromEntries(
            Object.entries(metrics.circuitStatus).map(([sourceId, state]) => [
              sourceId,
              { state: state.state, failureRate: (state.failureCount / (state.failureCount + state.successCount || 1) * 100).toFixed(1) + "%" },
            ])
          ),
        });
      } catch (err) {
        // Fallback: if queue service fails, use original Promise.allSettled approach
        console.error("[Scout] Queue service error, falling back to Promise.allSettled():", err);

        if (!IMPROVEMENTS_CONFIG.fallback.useQueueFallback) {
          throw err; // Re-throw if fallback disabled
        }

        const agentPromises = sources.map((source) =>
          runAgent(source, apiKey, send)
        );
        const results = await Promise.allSettled(agentPromises);

        results.forEach((result, i) => {
          const sourceId = sources[i].id;
          if (result.status === "fulfilled" && result.value) {
            agentResults[sourceId] = result.value;
            qualityScores[sourceId] = {
              overall: 100,
              recommendation: "use_as_is",
              qualityFlags: [],
            };
          }
        });
      }

      // Generate analysis
      send("analysis_start", {});
      const analysis = await generateAnalysis(
        sanitizedName,
        agentResults,
        sources,
        auditRecorder,
        accuracyCalculator,
        qualityScores
      );
      send("analysis_complete", { analysis });

      // Finalize audit trail
      try {
        await auditRecorder.finalizeAudit(auditId, analysis.overallScore);
        send("audit_complete", { auditId });
      } catch (err) {
        console.error("[Scout] Audit finalization error:", err);
      }

      // ========================================================================
      // CACHE RESULTS FOR FUTURE REQUESTS
      // Save to cache with metadata
      // ========================================================================

      if (IMPROVEMENTS_CONFIG.caching.enabled && !cacheHit) {
        try {
          await cacheManager.set(sanitizedName, sanitizedWebsite, {
            companyName: sanitizedName,
            website: sanitizedWebsite,
            agentResults,
            qualityScores,
            analysis,
            auditId,
            cachedAt: Date.now(),
          });

          send("cache_save", {
            companyName: sanitizedName,
            cacheKey: `${sanitizedName}|${sanitizedWebsite}`,
          });
        } catch (err) {
          console.error("[Scout] Cache save error:", err);
          // Don't throw - scout already completed
        }
      }

      send("scout_complete", {
        companyName: sanitizedName,
        results: agentResults,
        analysis,
        auditId,
        fromCache: false,
      });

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

async function runAgent(
  source: AgentSource,
  apiKey: string,
  send: (event: string, data: unknown) => void
): Promise<Record<string, unknown> | null> {
  send("agent_start", { sourceId: source.id, name: source.name });

  try {
    let result: Record<string, unknown> | null = null;
    const targetUrl = source.url;

    for await (const event of streamTinyFish(
      {
        url: targetUrl,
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
            result = event.resultJson;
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

    return result;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    send("agent_error", { sourceId: source.id, error: errorMessage });
    return null;
  }
}

async function generateAnalysis(
  companyName: string,
  results: Record<string, unknown>,
  sources: AgentSource[],
  auditRecorder: AuditRecorder,
  accuracyCalculator: SignalAccuracyCalculator,
  qualityScores: Record<string, unknown> = {}
) {
  const signals: Array<{
    type: "bullish" | "bearish" | "neutral";
    category: string;
    description: string;
    confidence: number;
  }> = [];

  const keyInsights: string[] = [];
  const riskFactors: string[] = [];
  const opportunities: string[] = [];
  let totalScore = 50;

  // ========================================================================
  // HELPER: Apply confidence adjustments and quality penalties
  // ========================================================================

  async function applyConfidenceAdjustment(
    signalType: string,
    baseConfidence: number,
    sourceId: string
  ): Promise<{ adjustedConfidence: number; explanation: string }> {
    let adjustedConfidence = baseConfidence;
    let explanation = "";

    // Apply accuracy adjustment
    if (IMPROVEMENTS_CONFIG.adaptiveConfidence.enabled) {
      try {
        const adjustment = await accuracyCalculator.getAdjustedConfidence(signalType, baseConfidence);
        adjustedConfidence *= adjustment.accuracyMultiplier;
        explanation += `Accuracy: ${(adjustment.accuracyMultiplier * 100).toFixed(0)}% `;
      } catch (err) {
        // Use base confidence if calculation fails
      }
    }

    // Apply quality penalty
    if (IMPROVEMENTS_CONFIG.dataQuality.enabled) {
      const quality = qualityScores[sourceId] as Record<string, number> | undefined;
      if (quality && quality.overall) {
        const qualityFactor = quality.overall / 100;
        adjustedConfidence *= qualityFactor;
        explanation += `Quality: ${quality.overall}% `;
      }
    }

    // Round to nearest integer
    adjustedConfidence = Math.round(adjustedConfidence);

    return { adjustedConfidence, explanation };
  }

  // Analyze funding data
  const funding = results["crunchbase"] as Record<string, unknown> | undefined;
  if (funding && !funding.error) {
    if (funding.totalRaised) {
      const { adjustedConfidence } = await applyConfidenceAdjustment("funding", 85, "crunchbase");
      signals.push({
        type: "bullish",
        category: "Funding",
        description: `Total raised: ${funding.totalRaised}`,
        confidence: adjustedConfidence,
      });
      totalScore += Math.round(10 * (adjustedConfidence / 85));
      keyInsights.push(`${companyName} has raised ${funding.totalRaised} in funding.`);
    }
    if (funding.lastRound) {
      keyInsights.push(
        `Most recent round: ${funding.lastRound}${funding.lastRoundAmount ? ` (${funding.lastRoundAmount})` : ""}`
      );
    }
    if (funding.investors && Array.isArray(funding.investors) && funding.investors.length > 0) {
      opportunities.push(
        `Backed by ${(funding.investors as string[]).slice(0, 3).join(", ")}${(funding.investors as string[]).length > 3 ? ` and ${(funding.investors as string[]).length - 3} others` : ""}`
      );
    }
  } else {
    signals.push({
      type: "neutral",
      category: "Funding",
      description: "No public funding data found",
      confidence: 40,
    });
  }

  // Analyze hiring data
  const hiring = results["linkedin-jobs"] as Record<string, unknown> | undefined;
  if (hiring && !hiring.error) {
    const openings = (hiring.totalOpenings as number) || 0;
    if (openings > 20) {
      const { adjustedConfidence } = await applyConfidenceAdjustment("hiring", 80, "linkedin-jobs");
      signals.push({
        type: "bullish",
        category: "Hiring",
        description: `Aggressive hiring: ${openings} open positions`,
        confidence: adjustedConfidence,
      });
      totalScore += Math.round(15 * (adjustedConfidence / 80));
      keyInsights.push(`${companyName} is aggressively hiring with ${openings}+ open positions.`);
    } else if (openings > 5) {
      const { adjustedConfidence } = await applyConfidenceAdjustment("hiring", 70, "linkedin-jobs");
      signals.push({
        type: "bullish",
        category: "Hiring",
        description: `Active hiring: ${openings} open positions`,
        confidence: adjustedConfidence,
      });
      totalScore += Math.round(8 * (adjustedConfidence / 70));
    } else if (openings === 0) {
      const { adjustedConfidence } = await applyConfidenceAdjustment("hiring", 50, "linkedin-jobs");
      signals.push({
        type: "bearish",
        category: "Hiring",
        description: "No open positions found",
        confidence: adjustedConfidence,
      });
      riskFactors.push("No active job listings could indicate hiring freeze or downsizing.");
      totalScore -= Math.round(5 * (adjustedConfidence / 50));
    }
  }

  // Analyze news sentiment
  const news = results["google-news"] as Record<string, unknown> | undefined;
  if (news && !news.error) {
    const sentiment = news.sentiment as string;
    if (sentiment === "positive") {
      const { adjustedConfidence } = await applyConfidenceAdjustment("press", 70, "google-news");
      signals.push({
        type: "bullish",
        category: "Press",
        description: "Positive media sentiment",
        confidence: adjustedConfidence,
      });
      totalScore += Math.round(8 * (adjustedConfidence / 70));
    } else if (sentiment === "negative") {
      const { adjustedConfidence } = await applyConfidenceAdjustment("press", 70, "google-news");
      signals.push({
        type: "bearish",
        category: "Press",
        description: "Negative media coverage detected",
        confidence: adjustedConfidence,
      });
      riskFactors.push("Recent negative press coverage may indicate challenges.");
      totalScore -= Math.round(10 * (adjustedConfidence / 70));
    }
    const articles = news.articles as Array<Record<string, string>> | undefined;
    if (articles && articles.length > 0) {
      keyInsights.push(`${articles.length} recent news articles found in the past month.`);
    }
  }

  // Analyze pricing
  const pricing = results["pricing"] as Record<string, unknown> | undefined;
  if (pricing && !pricing.error) {
    const plans = pricing.plans as Array<Record<string, unknown>> | undefined;
    if (plans && plans.length > 0) {
      keyInsights.push(
        `${plans.length} pricing plans discovered. Pricing model: ${pricing.model || "unknown"}.`
      );
      opportunities.push("Transparent pricing enables competitive positioning analysis.");
    }
    if (pricing.freeTrialAvailable) {
      keyInsights.push("Free trial available — indicates product-led growth strategy.");
    }
  }

  // Analyze social
  const social = results["twitter"] as Record<string, unknown> | undefined;
  if (social && !social.error) {
    const sentiment = social.sentiment as string;
    if (sentiment === "positive") {
      const { adjustedConfidence } = await applyConfidenceAdjustment("social", 60, "twitter");
      totalScore += Math.round(5 * (adjustedConfidence / 60));
      signals.push({
        type: "bullish",
        category: "Social",
        description: "Positive social media sentiment",
        confidence: adjustedConfidence,
      });

    } else if (sentiment === "negative") {
      const { adjustedConfidence } = await applyConfidenceAdjustment("social", 60, "twitter");
      totalScore -= Math.round(5 * (adjustedConfidence / 60));
      riskFactors.push("Negative social media sentiment detected.");
    }
  }

  // Analyze reviews
  const reviews = results["g2-reviews"] as Record<string, unknown> | undefined;
  if (reviews && !reviews.error) {
    if (reviews.overallRating) {
      const rating = parseFloat(reviews.overallRating as string);
      if (rating >= 4.0) {
        const { adjustedConfidence } = await applyConfidenceAdjustment("reviews", 75, "g2-reviews");
        signals.push({
          type: "bullish",
          category: "Product",
          description: `Strong G2 rating: ${reviews.overallRating}`,
          confidence: adjustedConfidence,
        });
        totalScore += Math.round(10 * (adjustedConfidence / 75));
      } else if (rating < 3.0) {
        const { adjustedConfidence } = await applyConfidenceAdjustment("reviews", 75, "g2-reviews");
        signals.push({
          type: "bearish",
          category: "Product",
          description: `Low G2 rating: ${reviews.overallRating}`,
          confidence: adjustedConfidence,
        });
        totalScore -= Math.round(8 * (adjustedConfidence / 75));
      }
    }
  }

  // Cap the score
  totalScore = Math.max(0, Math.min(100, totalScore));

  // Generate recommendation
  let recommendation = "";
  if (totalScore >= 75) {
    recommendation = `${companyName} shows strong signals across multiple dimensions. This is a high-potential target for engagement.`;
  } else if (totalScore >= 50) {
    recommendation = `${companyName} presents moderate opportunity. Key strengths exist but further validation is recommended before deep engagement.`;
  } else {
    recommendation = `${companyName} shows limited public signals. Consider additional research through direct outreach before allocating resources.`;
  }

  const successfulSources = sources.filter((s) => results[s.id] && !(results[s.id] as Record<string, unknown>).error);
  if (keyInsights.length === 0) {
    keyInsights.push(`Scanned ${successfulSources.length} of ${sources.length} sources successfully.`);
  }

  return {
    overallScore: totalScore,
    signals,
    recommendation,
    keyInsights,
    riskFactors,
    opportunities,
  };
}
