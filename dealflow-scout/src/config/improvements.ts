/**
 * Enterprise-Grade Improvements Configuration
 *
 * Controls the 5 critical architectural improvements:
 * 1. Agent Throttling with Circuit Breaker
 * 2. Result Caching with Freshness Checking
 * 3. Score Audit Trail
 * 4. Adaptive Confidence Scoring
 * 5. Data Quality Scoring
 */

export const IMPROVEMENTS_CONFIG = {
  // Agent Throttling: Prevents API hammering, implements retry with backoff
  agentThrottling: {
    enabled: true,
    maxConcurrent: 4, // Process 4 agents at a time
    retryAttempts: 3,
    initialBackoff: 1000, // 1 second
    maxBackoff: 32000, // 32 seconds, ~5 retries before giving up
    circuitBreakerThreshold: 0.5, // Open circuit if >50% failures
    circuitBreakerTimeout: 30000, // 30 seconds before half-open test
  },

  // Caching: Deduplicates requests, saves API costs
  caching: {
    enabled: true,
    freshnessDays: 1, // <24h = use cached immediately
    staleDays: 7, // 24h-7d = return cached but queue refresh
    expiryDays: 30, // >30d = discard cache entry
    maxSizeBytes: 500 * 1024 * 1024, // 500MB cache limit
    inFlightDeduplication: true, // Prevent concurrent same-company scouts
  },

  // Audit Trail: Full transparency and reproducibility
  auditTrail: {
    enabled: true,
    retentionDays: 90,
    scoringVersion: "v1.0",
    persistPath: "/tmp/dealflow-scout-audit",
  },

  // Adaptive Confidence: Learn from past signal accuracy
  adaptiveConfidence: {
    enabled: true,
    minSampleSize: 10, // Need 10 signals before adjusting confidence
    priorAccuracy: 0.7, // Start at 70% before any data
    persistPath: "/tmp/dealflow-scout-accuracy",
  },

  // Data Quality: Prevent garbage-in-garbage-out
  dataQuality: {
    enabled: true,
    minAcceptableQuality: 50, // 0-100, below = "do not use"
    detectAnomalies: true,
    flagStaleData: true,
    checkCompleteness: true,
  },

  // Global fallback: if any improvement fails, what's the behavior?
  fallback: {
    // If queue service fails, revert to Promise.allSettled()
    useQueueFallback: true,
    // If cache unavailable, proceed without caching
    useCacheFallback: true,
    // If audit fails, proceed without audit trail
    useAuditFallback: true,
  },
} as const;

export type ImprovementsConfig = typeof IMPROVEMENTS_CONFIG;
