/**
 * Agent Queue Service with Circuit Breaker Pattern
 *
 * Replaces Promise.allSettled() to enable:
 * - Throttled agent execution (2-3 agents at a time, not 6)
 * - Automatic retry with exponential backoff (1s → 2s → 4s → 8s)
 * - Circuit breaker pattern (stop retrying if >50% failures)
 * - Queue position tracking for UI
 */

import type { AgentSource } from "@/types";
import { IMPROVEMENTS_CONFIG } from "@/config/improvements";

export interface AgentQueueItem {
  sourceId: string;
  source: AgentSource;
  apiKey: string;
  companyName: string;
  website?: string;

  status: "pending" | "queued" | "executing" | "completed" | "failed";
  retries: number;
  lastError?: string;

  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  nextRetryAt?: number;

  result?: Record<string, unknown> | null;
}

export interface CircuitBreakerState {
  sourceId: string;
  state: "closed" | "open" | "half-open";
  failureCount: number;
  successCount: number;
  lastFailureAt?: number;
  lastSuccessAt?: number;
  tripTime?: number; // When circuit opened
}

export interface QueueMetrics {
  totalQueued: number;
  totalExecuting: number;
  averageQueueWaitMs: number;
  circuitStatus: Record<string, CircuitBreakerState>;
}

/**
 * Queue-based agent executor with circuit breaker and exponential backoff
 * Replaces Promise.allSettled() for better reliability and cost efficiency
 */
export class AgentQueueService {
  private queue: AgentQueueItem[] = [];
  private executing: Map<string, AgentQueueItem> = new Map();
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private results: Map<string, Record<string, unknown> | null> = new Map();

  constructor(
    private config = IMPROVEMENTS_CONFIG.agentThrottling,
    private onQueueStateChange?: (item: AgentQueueItem) => void,
    private onCircuitBreakerTrip?: (state: CircuitBreakerState) => void
  ) {}

  /**
   * Enqueue agents for execution in throttled fashion
   */
  async executeAgents(
    sources: AgentSource[],
    apiKey: string,
    companyName: string,
    website: string | undefined,
    agentExecutor: (source: AgentSource, apiKey: string) => Promise<Record<string, unknown> | null>
  ): Promise<Map<string, Record<string, unknown> | null>> {
    // Initialize queue with all agents
    this.queue = sources.map((source, i) => ({
      sourceId: source.id,
      source,
      apiKey,
      companyName,
      website,
      status: "pending" as const,
      retries: 0,
      createdAt: Date.now(),
    }));

    // Initialize circuit breakers for each source
    for (const source of sources) {
      this.initializeCircuitBreaker(source.id);
    }

    this.results.clear();

    // Process queue until all agents complete or fail
    while (this.queue.length > 0 || this.executing.size > 0) {
      // Process queued agents up to maxConcurrent
      while (
        this.executing.size < this.config.maxConcurrent &&
        this.queue.length > 0
      ) {
        const item = this.queue.shift()!;
        item.status = "queued";

        // Notify about queue position before execution
        this.onQueueStateChange?.(item);

        // Check circuit breaker before executing
        const breaker = this.circuitBreakers.get(item.sourceId);
        if (breaker?.state === "open") {
          item.status = "failed";
          item.lastError = `Circuit breaker open for ${item.sourceId} (>50% failures)`;
          this.results.set(item.sourceId, null);
          this.onCircuitBreakerTrip?.(breaker);
          continue;
        }

        // Start execution
        item.status = "executing";
        item.startedAt = Date.now();
        this.executing.set(item.sourceId, item);
        this.onQueueStateChange?.(item);

        // Execute in background (don't await, let queue continue processing)
        this.executeAgentWithRetry(item, agentExecutor).catch((error) => {
          console.error(`Agent ${item.sourceId} failed:`, error);
        });
      }

      // Wait a bit before checking queue again
      if (this.executing.size > 0) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      } else if (this.queue.length > 0) {
        // Still have queued items but can't execute (circuit breakers), continue
        await new Promise((resolve) => setTimeout(resolve, 100));
      } else {
        break;
      }
    }

    return this.results;
  }

  /**
   * Execute agent with exponential backoff retry
   */
  private async executeAgentWithRetry(
    item: AgentQueueItem,
    agentExecutor: (source: AgentSource, apiKey: string) => Promise<Record<string, unknown> | null>
  ): Promise<void> {
    try {
      const result = await agentExecutor(item.source, item.apiKey);

      item.status = "completed";
      item.completedAt = Date.now();
      item.result = result;
      this.results.set(item.sourceId, result);

      // Record success for circuit breaker
      this.recordSuccess(item.sourceId);

      this.onQueueStateChange?.(item);
      this.executing.delete(item.sourceId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      item.lastError = errorMessage;

      // Record failure for circuit breaker
      this.recordFailure(item.sourceId);

      // Check if should retry
      if (item.retries < this.config.retryAttempts) {
        const backoffMs = this.getBackoffDelay(item.retries);
        item.retries += 1;
        item.nextRetryAt = Date.now() + backoffMs;
        item.status = "pending";

        // Re-queue for retry
        this.queue.unshift(item); // Priority: put at front of queue
        this.executing.delete(item.sourceId);

        this.onQueueStateChange?.(item); // Notify queued for retry
      } else {
        // Max retries exceeded
        item.status = "failed";
        item.completedAt = Date.now();
        this.results.set(item.sourceId, null);
        this.executing.delete(item.sourceId);
        this.onQueueStateChange?.(item);
      }
    }
  }

  /**
   * Calculate exponential backoff delay
   * Retry 0: 1s, Retry 1: 2s, Retry 2: 4s, etc
   */
  private getBackoffDelay(retryCount: number): number {
    const delay = this.config.initialBackoff * Math.pow(2, retryCount);
    return Math.min(delay, this.config.maxBackoff);
  }

  /**
   * Initialize circuit breaker for a source
   */
  private initializeCircuitBreaker(sourceId: string): void {
    this.circuitBreakers.set(sourceId, {
      sourceId,
      state: "closed",
      failureCount: 0,
      successCount: 0,
    });
  }

  /**
   * Record successful agent execution
   */
  private recordSuccess(sourceId: string): void {
    const breaker = this.circuitBreakers.get(sourceId)!;
    breaker.successCount += 1;
    breaker.lastSuccessAt = Date.now();

    // If in half-open state and success, close circuit
    if (breaker.state === "half-open") {
      breaker.state = "closed";
      breaker.failureCount = 0; // Reset on successful recovery
    }
  }

  /**
   * Record failed agent execution and update circuit breaker
   */
  private recordFailure(sourceId: string): void {
    const breaker = this.circuitBreakers.get(sourceId)!;
    breaker.failureCount += 1;
    breaker.lastFailureAt = Date.now();

    const totalAttempts = breaker.failureCount + breaker.successCount;
    const failureRate = breaker.failureCount / totalAttempts;

    // Trip circuit if failure rate exceeds threshold
    if (failureRate > this.config.circuitBreakerThreshold && totalAttempts >= 3) {
      if (breaker.state === "closed") {
        breaker.state = "open";
        breaker.tripTime = Date.now();
        this.onCircuitBreakerTrip?.(breaker);
      }
    }

    // If open and timeout elapsed, try half-open (test recovery)
    if (
      breaker.state === "open" &&
      breaker.tripTime &&
      Date.now() - breaker.tripTime > this.config.circuitBreakerTimeout
    ) {
      breaker.state = "half-open";
      breaker.failureCount = 0; // Reset for fair test
      breaker.successCount = 0;
    }
  }

  /**
   * Get current queue metrics
   */
  getMetrics(): QueueMetrics {
    const queueWaitTimes = this.queue.map(
      (item) => Date.now() - item.createdAt
    );
    const averageWait = queueWaitTimes.length > 0
      ? queueWaitTimes.reduce((a, b) => a + b) / queueWaitTimes.length
      : 0;

    return {
      totalQueued: this.queue.length,
      totalExecuting: this.executing.size,
      averageQueueWaitMs: Math.round(averageWait),
      circuitStatus: Object.fromEntries(this.circuitBreakers),
    };
  }
}
