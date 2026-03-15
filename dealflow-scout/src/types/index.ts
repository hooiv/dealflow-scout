export interface ScoutTarget {
  companyName: string;
  website?: string;
  industry?: string;
}

export interface AgentSource {
  id: string;
  name: string;
  icon: string;
  url: string;
  goal: string;
  category: "funding" | "hiring" | "news" | "pricing" | "social" | "regulatory";
  browserProfile: "lite" | "stealth";
}

export interface AgentStatus {
  sourceId: string;
  status: "pending" | "connecting" | "running" | "completed" | "failed";
  progress?: string;
  streamingUrl?: string;
  result?: Record<string, unknown>;
  error?: string;
  startedAt?: number;
  completedAt?: number;
}

export interface ScoutResult {
  companyName: string;
  scannedAt: string;
  sources: AgentStatus[];
  funding?: FundingData;
  hiring?: HiringData;
  news?: NewsData;
  pricing?: PricingData;
  social?: SocialData;
  regulatory?: RegulatoryData;
  analysis?: AnalysisSummary;
}

export interface FundingData {
  totalRaised?: string;
  lastRound?: string;
  lastRoundAmount?: string;
  lastRoundDate?: string;
  investors?: string[];
  valuation?: string;
  stage?: string;
}

export interface HiringData {
  totalOpenings?: number;
  roles?: { title: string; location: string; department?: string; posted?: string }[];
  hiringTrend?: "aggressive" | "moderate" | "stable" | "slowing";
  keyDepartments?: string[];
}

export interface NewsData {
  articles?: { title: string; source: string; date: string; url?: string; summary?: string }[];
  sentiment?: "positive" | "neutral" | "negative" | "mixed";
}

export interface PricingData {
  plans?: { name: string; price: string; features?: string[]; interval?: string }[];
  model?: string;
  freeTrialAvailable?: boolean;
}

export interface SocialData {
  followers?: number;
  recentPosts?: { content: string; date: string; engagement?: string }[];
  growthTrend?: string;
}

export interface RegulatoryData {
  filings?: { type: string; date: string; status: string; description?: string }[];
  licenses?: string[];
  compliance?: string[];
}

export interface AnalysisSummary {
  overallScore: number;
  signals: Signal[];
  recommendation: string;
  keyInsights: string[];
  riskFactors: string[];
  opportunities: string[];
}

export interface Signal {
  type: "bullish" | "bearish" | "neutral";
  category: string;
  description: string;
  confidence: number;
}

export type ScoutPhase = "input" | "scouting" | "results";

// ============================================================================
// QUEUE & CIRCUIT BREAKER TYPES (Enterprise Improvement #1)
// ============================================================================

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
  tripTime?: number;
}

export interface QueueMetrics {
  totalQueued: number;
  totalExecuting: number;
  averageQueueWaitMs: number;
  circuitStatus: Record<string, CircuitBreakerState>;
}

// ============================================================================
// CACHE TYPES (Enterprise Improvement #2)
// ============================================================================

export interface CacheEntry {
  cacheKey: string;
  companyName: string;
  website?: string;
  agentResults: Record<string, unknown>;
  qualityScores?: Record<string, unknown>;
  analysis: AnalysisSummary | null;
  auditId?: string;
  cachedAt: number;
  expiresAt?: number;
  freshness: "fresh" | "stale" | "expired";
  dataQuality?: number; // 0-100
}

export interface CacheFreshness {
  fresh: number; // < 24 hours
  stale: number; // 24 hours to 7 days
  expired: number; // > 7 days
}

// ============================================================================
// AUDIT TRAIL TYPES (Enterprise Improvement #3)
// ============================================================================

export interface ScoringAuditTrail {
  auditId: string;
  scoutId?: string;
  companyName: string;
  scoringVersion: string;
  scoredAt: number;

  inputs: {
    agentResults: Record<string, unknown>;
    selectedSources: string[];
    requestParams: Record<string, unknown>;
  };

  scoreBreakdown: {
    baseScore: number;
    signals: SignalContribution[];
    adjustments: ScoreAdjustment[];
    finalScore: number;
  };

  signals: DetailedSignal[];
  decisionPath: string[];
}

export interface SignalContribution {
  signalType: "bullish" | "bearish" | "neutral";
  category: string;
  description: string;
  baseConfidence: number;
  adjustedConfidence: number;
  dataQuality: number;
  sourceContributions: {
    sourceId: string;
    data: unknown;
    dataAge: number;
    dataQualityFlags: string[];
  }[];
  scoreImpact: number;
  reasonText: string;
}

export interface ScoreAdjustment {
  reason: string;
  impactPoints: number;
  details: Record<string, unknown>;
}

export interface DetailedSignal {
  id: string;
  type: "bullish" | "bearish" | "neutral";
  category: string;
  description: string;
  confidence: number;
  dataQuality: number;
  reproducible: boolean;
  lastVerifiedAt?: number;
}

// ============================================================================
// ADAPTIVE CONFIDENCE TYPES (Enterprise Improvement #4)
// ============================================================================

export interface SignalAccuracy {
  signalType: string;
  baseConfidence: number;

  statistics: {
    totalSignals: number;
    confirmedCount: number;
    accuracyRate: number;
    confidenceInterval95: [number, number];
    lastUpdatedAt: number;
  };

  priorAccuracy: number;
  posteriorAccuracy: number;
  sampleSize: number;
  halfLifeDays: number;
}

export interface ConfidenceAdjustment {
  originalConfidence: number;
  accuracyMultiplier: number;
  adjustedConfidence: number;
  reasoning: string;
  sampleSize: number;
  uncertaintyPenalty?: number;
}

export interface SignalVerification {
  signalId: string;
  original: {
    signalType: string;
    company: string;
    date: number;
    confidence: number;
    description: string;
  };
  verification: {
    verifiedAt: number;
    confirmed: boolean;
    evidence: string;
    confidence: number;
  };
  tags: string[];
}

// ============================================================================
// DATA QUALITY TYPES (Enterprise Improvement #5)
// ============================================================================

export interface DataQualityScore {
  overall: number;
  dimensions: {
    freshness: {
      score: number;
      age: number;
      maxAcceptableAge: number;
      status: "fresh" | "stale" | "ancient";
    };
    completeness: {
      score: number;
      missingFields: string[];
      coverage: number;
    };
    consistency: {
      score: number;
      anomalies: DataAnomaly[];
    };
    reliability: {
      score: number;
      sourceCredibility: "high" | "medium" | "low";
      extractionConfidence: number;
    };
  };
  qualityFlags: QualityFlag[];
  recommendation: "use_as_is" | "use_with_caution" | "do_not_use";
  penalties: number[];
}

export interface DataAnomaly {
  type: "outlier" | "missing" | "inconsistent" | "unexpected_type";
  field: string;
  expected: unknown;
  actual: unknown;
  severity: "low" | "medium" | "high";
  description: string;
}

export interface QualityFlag {
  flag: string;
  severity: "warning" | "critical";
  impact: number;
  suggestion: string;
}

export interface FreshnessThreshold {
  category: string;
  maxAcceptableAge: number;
  decayPerDay: number;
}
