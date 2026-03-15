/**
 * Data Quality Assessor
 *
 * Validates data before scoring:
 * - Checks freshness of source data
 * - Detects anomalies (e.g., 1000 jobs for 100-person company)
 * - Validates completeness (required fields present)
 * - Checks consistency (e.g., lastRound <= totalRaised)
 * - Produces quality score (0-100%) for each agent result
 * - Recommendation: "use_as_is", "use_with_caution", "do_not_use"
 *
 * Impact: Prevents garbage-in-garbage-out, improves scoring accuracy
 */

import { IMPROVEMENTS_CONFIG } from "@/config/improvements";
import type { DataQualityScore, DataAnomaly, QualityFlag } from "@/types";

/**
 * Quality assessment rules per agent type
 */
const QUALITY_RULES = {
  "crunchbase": {
    requiredFields: ["totalRaised"],
    optionalFields: ["lastRound", "investors", "valuation", "stage"],
    maxAcceptableAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  "linkedin-jobs": {
    requiredFields: ["totalOpenings"],
    optionalFields: [],
    maxAcceptableAge: 1 * 24 * 60 * 60 * 1000, // 1 day (jobs change frequently)
  },
  "google-news": {
    requiredFields: ["articles"],
    optionalFields: ["sentiment"],
    maxAcceptableAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  "pricing-page": {
    requiredFields: [],
    optionalFields: ["plans", "model"],
    maxAcceptableAge: 30 * 24 * 60 * 60 * 1000, // 30 days (pricing stable)
  },
  "twitter": {
    requiredFields: [],
    optionalFields: ["followers", "recentPosts", "sentiment"],
    maxAcceptableAge: 1 * 24 * 60 * 60 * 1000, // 1 day
  },
  "g2-reviews": {
    requiredFields: ["rating"],
    optionalFields: ["reviews", "sentiment"],
    maxAcceptableAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  },
};

/**
 * Data Quality Assessor: Validates data and produces quality scores
 */
export class DataQualityAssessor {
  /**
   * Assess freshness of data
   */
  private assessFreshness(dataCollectionTime: number, sourceId: string): {
    score: number;
    status: "fresh" | "stale" | "ancient";
    age: number;
  } {
    const age = Date.now() - dataCollectionTime;
    const maxAge = QUALITY_RULES[sourceId as keyof typeof QUALITY_RULES]?.maxAcceptableAge
      || (7 * 24 * 60 * 60 * 1000); // Default 7 days

    if (age < maxAge) {
      return { score: 100, status: "fresh", age };
    } else if (age < maxAge * 2) {
      return { score: 60, status: "stale", age };
    } else {
      return { score: 20, status: "ancient", age };
    }
  }

  /**
   * Assess completeness of data
   */
  private assessCompleteness(
    data: Record<string, unknown>,
    sourceId: string
  ): { score: number; missingFields: string[] } {
    const rules = QUALITY_RULES[sourceId as keyof typeof QUALITY_RULES];
    if (!rules) {
      return { score: 100, missingFields: [] }; // Unknown source = assume complete
    }

    const missingFields = rules.requiredFields.filter((field) => !data[field]);

    return {
      score: 100 * (1 - missingFields.length / Math.max(1, rules.requiredFields.length)),
      missingFields,
    };
  }

  /**
   * Detect data anomalies using hardcoded rules
   */
  private detectAnomalies(sourceId: string, data: Record<string, unknown>): DataAnomaly[] {
    const anomalies: DataAnomaly[] = [];

    // FUNDING: lastRoundAmount > totalRaised
    if (sourceId === "crunchbase") {
      const lastRound = this.parseNumber(data.lastRoundAmount);
      const total = this.parseNumber(data.totalRaised);

      if (lastRound > 0 && total > 0 && lastRound > total) {
        anomalies.push({
          type: "inconsistent",
          field: "lastRoundAmount vs totalRaised",
          expected: "lastRoundAmount <= totalRaised",
          actual: `lastRound: $${lastRound}M, total: $${total}M`,
          severity: "high",
          description: "Last round amount exceeds total raised — data inconsistency",
        });
      }
    }

    // HIRING: job openings >> company employee count
    if (sourceId === "linkedin-jobs") {
      const openings = data.totalOpenings as number || 0;
      const employees = this.parseNumber(data.companyEmployeeCount) || 100;

      if (openings > employees * 5) {
        anomalies.push({
          type: "outlier",
          field: "totalOpenings",
          expected: `< ${employees * 5}`,
          actual: openings,
          severity: "high",
          description: `Job openings (${openings}) exceed 5x company size (${employees}) — unusually aggressive or data error`,
        });
      }

      // Job market: 0 openings with 1000+ employee company
      if (openings === 0 && employees > 1000) {
        anomalies.push({
          type: "missing",
          field: "totalOpenings",
          expected: "> 0 for large company",
          actual: 0,
          severity: "medium",
          description: "Large company with 0 job openings — extraction error or hiring freeze",
        });
      }
    }

    // NEWS: article date in future
    if (sourceId === "google-news") {
      const articles = (data.articles as Array<{ date?: string }>) || [];
      const today = Date.now();

      for (const article of articles) {
        if (!article.date) continue;

        const articleDate = new Date(article.date).getTime();
        if (articleDate > today) {
          anomalies.push({
            type: "unexpected_type",
            field: "article.date",
            expected: "date <= now",
            actual: article.date,
            severity: "high",
            description: "Article date is in the future — extraction error",
          });
          break; // Only flag first future date
        }
      }
    }

    // REVIEWS: rating out of bounds
    if (sourceId === "g2-reviews") {
      const rating = data.rating as number;
      if (typeof rating === "number" && (rating < 0 || rating > 5)) {
        anomalies.push({
          type: "outlier",
          field: "rating",
          expected: "0-5 range",
          actual: rating,
          severity: "high",
          description: "Rating is out of valid range (0-5) — data corruption",
        });
      }
    }

    return anomalies;
  }

  /**
   * Helper: parse number from string (e.g., "$500M" → 500)
   */
  private parseNumber(value: unknown): number {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const match = value.match(/[\d.]+/);
      return match ? parseFloat(match[0]) : 0;
    }
    return 0;
  }

  /**
   * Comprehensive quality assessment
   */
  async assessQuality(
    sourceId: string,
    data: Record<string, unknown>,
    collectionTime: number
  ): Promise<DataQualityScore> {
    if (!IMPROVEMENTS_CONFIG.dataQuality.enabled) {
      // If quality checking disabled, return perfect score
      return {
        overall: 100,
        dimensions: {
          freshness: { score: 100, age: 0, maxAcceptableAge: 0, status: "fresh" },
          completeness: { score: 100, missingFields: [], coverage: 100 },
          consistency: { score: 100, anomalies: [] },
          reliability: { score: 100, sourceCredibility: "high", extractionConfidence: 95 },
        },
        qualityFlags: [],
        recommendation: "use_as_is",
        penalties: [],
      };
    }

    // Assess each dimension
    const freshness = IMPROVEMENTS_CONFIG.dataQuality.flagStaleData
      ? this.assessFreshness(collectionTime, sourceId)
      : { score: 100, status: "fresh" as const, age: 0 };

    const completeness = IMPROVEMENTS_CONFIG.dataQuality.checkCompleteness
      ? this.assertCompleteness(data, sourceId)
      : { score: 100, missingFields: [] };

    const anomalies = IMPROVEMENTS_CONFIG.dataQuality.detectAnomalies
      ? this.detectAnomalies(sourceId, data)
      : [];

    const consistency = {
      score: 100 - Math.min(50, anomalies.length * 10),
      anomalies,
    };

    // Composite score: weighted average
    const overall = Math.round(
      freshness.score * 0.25 + // 25% freshness
      completeness.score * 0.25 + // 25% completeness
      consistency.score * 0.30 + // 30% consistency
      90 * 0.20 // 20% baseline reliability (assume TinyFish is 90% reliable)
    );

    // Generate quality flags
    const qualityFlags: QualityFlag[] = [];

    if (freshness.status === "ancient") {
      qualityFlags.push({
        flag: "data_too_old",
        severity: "critical",
        impact: 20,
        suggestion: "Data is older than 14 days. Consider running a fresh scout.",
      });
    } else if (freshness.status === "stale") {
      qualityFlags.push({
        flag: "data_stale",
        severity: "warning",
        impact: 10,
        suggestion: "Data is 7+ days old. Consider refreshing.",
      });
    }

    if (completeness.missingFields.length > 0) {
      qualityFlags.push({
        flag: "missing_fields",
        severity: "warning",
        impact: 5 + completeness.missingFields.length,
        suggestion: `Missing fields: ${completeness.missingFields.join(", ")}`,
      });
    }

    for (const anomaly of anomalies) {
      qualityFlags.push({
        flag: `anomaly_${anomaly.type}_${anomaly.field.replace(/\./g, "_")}`,
        severity: anomaly.severity === "high" ? "critical" : "warning",
        impact: anomaly.severity === "high" ? 20 : 10,
        suggestion: anomaly.description,
      });
    }

    return {
      overall,
      dimensions: {
        freshness: { ...freshness, maxAcceptableAge: QUALITY_RULES[sourceId as keyof typeof QUALITY_RULES]?.maxAcceptableAge || 0 },
        completeness: { score: completeness.score, missingFields: completeness.missingFields, coverage: completeness.score },
        consistency: { score: consistency.score, anomalies },
        reliability: {
          score: 90,
          sourceCredibility: "high",
          extractionConfidence: 85,
        },
      },
      qualityFlags,
      recommendation: overall > 80 ? "use_as_is" : overall > 50 ? "use_with_caution" : "do_not_use",
      penalties: qualityFlags.map((f) => f.impact),
    };
  }

  /**
   * Helper: assess completeness wrapper
   */
  private assertCompleteness(data: Record<string, unknown>, sourceId: string) {
    return this.assessCompleteness(data, sourceId);
  }
}
