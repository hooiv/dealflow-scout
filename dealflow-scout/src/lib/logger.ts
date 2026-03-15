/**
 * Client-side event logging for analytics and debugging
 */

interface LogEvent {
  timestamp: number;
  type: "scout_start" | "scout_complete" | "scout_error" | "agent_retry" | "export" | "share" | "comparison";
  duration?: number;
  sourceId?: string;
  error?: string;
  metadata?: Record<string, unknown>;
}

class Logger {
  private events: LogEvent[] = [];
  private readonly maxEvents = 100;

  log(
    type: LogEvent["type"],
    data?: Omit<LogEvent, "timestamp" | "type">
  ) {
    const event: LogEvent = {
      timestamp: Date.now(),
      type,
      ...data,
    };

    this.events.push(event);

    // Keep only recent events
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    // Log to console in development
    if (process.env.NODE_ENV === "development") {
      console.log(`[${type}]`, event);
    }

    // Store in localStorage for debugging
    try {
      localStorage.setItem("_dealflow_logs", JSON.stringify(this.events.slice(-20)));
    } catch {
      // Storage full or unavailable
    }
  }

  getEvents() {
    return this.events;
  }

  exportLogs() {
    return JSON.stringify(this.events, null, 2);
  }

  clear() {
    this.events = [];
    localStorage.removeItem("_dealflow_logs");
  }
}

export const logger = new Logger();

/**
 * Performance monitoring
 */
export function recordScoutMetric(
  companyName: string,
  durationMs: number,
  successCount: number,
  totalAgents: number
) {
  logger.log("scout_complete", {
    duration: durationMs,
    metadata: {
      companyName,
      successCount,
      totalAgents,
      successRate: (successCount / totalAgents) * 100,
    },
  });
}

export function recordAgentRetry(sourceId: string, attemptNumber: number) {
  logger.log("agent_retry", {
    sourceId,
    metadata: { attemptNumber },
  });
}

export function recordExport(format: "json" | "csv" | "markdown" | "pdf") {
  logger.log("export", {
    metadata: { format },
  });
}

export function recordShare(platform: "twitter" | "linkedin" | "email") {
  logger.log("share", {
    metadata: { platform },
  });
}
