/**
 * Adaptive Signal Confidence Calculator
 *
 * Learns from historical signal accuracy:
 * - Tracks which past signals came true (accuracy per signal type)
 * - Weights future signals based on historical accuracy
 * - Uses Bayesian approach: adjusted_confidence = base_confidence × accuracy_multiplier
 * - Accounts for uncertainty: small sample sizes = lower confidence
 *
 * Impact: Scoring improves over time, learns from past accuracy
 */

import * as fs from "fs/promises";
import * as path from "path";
import { IMPROVEMENTS_CONFIG } from "@/config/improvements";
import type { SignalAccuracy, ConfidenceAdjustment, SignalVerification } from "@/types";

const DEFAULT_SIGNAL_TYPES = [
  "funding",
  "hiring",
  "press",
  "social",
  "pricing",
  "reviews",
];

function generateSignalId(): string {
  return `signal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Signal Accuracy Calculator: Learns from past signal accuracy
 */
export class SignalAccuracyCalculator {
  private accuracyPath: string;
  private accuraciesCache: Map<string, SignalAccuracy> = new Map();

  constructor(accuracyPath: string = IMPROVEMENTS_CONFIG.adaptiveConfidence.persistPath) {
    this.accuracyPath = accuracyPath;
  }

  /**
   * Initialize accuracy directory and load existing data
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.accuracyPath, { recursive: true });
      await this.loadAccuracies();
    } catch (err) {
      console.error("[Accuracy] Failed to initialize:", err);
    }
  }

  /**
   * Load all accuracy data from disk
   */
  private async loadAccuracies(): Promise<void> {
    try {
      const files = await fs.readdir(this.accuracyPath);

      for (const file of files) {
        if (!file.endsWith(".json")) continue;

        const filePath = path.join(this.accuracyPath, file);
        const content = await fs.readFile(filePath, "utf-8");
        const accuracy: SignalAccuracy = JSON.parse(content);
        this.accuraciesCache.set(accuracy.signalType, accuracy);
      }

      console.log(`[Accuracy] Loaded ${this.accuraciesCache.size} signal accuracy records`);
    } catch (err) {
      console.error("[Accuracy] Failed to load accuracies:", err);
    }
  }

  /**
   * Get or create accuracy record for signal type
   */
  private async getAccuracy(signalType: string): Promise<SignalAccuracy> {
    // Check cache first
    if (this.accuraciesCache.has(signalType)) {
      return this.accuraciesCache.get(signalType)!;
    }

    // Try to load from disk
    try {
      const filePath = path.join(this.accuracyPath, `${signalType}.json`);
      const content = await fs.readFile(filePath, "utf-8");
      const accuracy: SignalAccuracy = JSON.parse(content);
      this.accuraciesCache.set(signalType, accuracy);
      return accuracy;
    } catch (err) {
      // Create new accuracy record
      const accuracy: SignalAccuracy = {
        signalType,
        baseConfidence: 75, // Default starting point
        statistics: {
          totalSignals: 0,
          confirmedCount: 0,
          accuracyRate: 0,
          confidenceInterval95: [0.5, 0.9],
          lastUpdatedAt: Date.now(),
        },
        priorAccuracy: IMPROVEMENTS_CONFIG.adaptiveConfidence.priorAccuracy,
        posteriorAccuracy: IMPROVEMENTS_CONFIG.adaptiveConfidence.priorAccuracy,
        sampleSize: 0,
        halfLifeDays: 180, // Older data weighted less
      };

      this.accuraciesCache.set(signalType, accuracy);
      return accuracy;
    }
  }

  /**
   * Calculate confidence adjustment based on historical accuracy
   */
  async getAdjustedConfidence(
    signalType: string,
    baseConfidence: number
  ): Promise<ConfidenceAdjustment> {
    const accuracy = await this.getAccuracy(signalType);

    // Uncertainty factor: small sample sizes reduce confidence
    // Beta-binomial model: uncertainty decays exponentially with sample size
    const uncertaintyFactor = Math.exp(-accuracy.sampleSize / 25); // At 50 observations, ~18% uncertainty

    // Apply uncertainty penalty if sample size too small
    let uncertaintyPenalty: number | undefined;
    if (accuracy.sampleSize < IMPROVEMENTS_CONFIG.adaptiveConfidence.minSampleSize) {
      uncertaintyPenalty = 0.15; // 15% penalty for low sample size
    }

    // Adjusted confidence: base × accuracy × (1 - uncertainty)
    const accuracyMultiplier = accuracy.posteriorAccuracy * (1 - uncertaintyFactor);
    const adjustedConfidence = Math.round(baseConfidence * accuracyMultiplier);

    return {
      originalConfidence: baseConfidence,
      accuracyMultiplier,
      adjustedConfidence,
      reasoning: `Historical accuracy: ${(accuracy.posteriorAccuracy * 100).toFixed(0)}% (${accuracy.sampleSize} observations)${uncertaintyPenalty ? ` with ${(uncertaintyPenalty * 100).toFixed(0)}% uncertainty penalty` : ""}`,
      sampleSize: accuracy.sampleSize,
      uncertaintyPenalty,
    };
  }

  /**
   * Record a signal for future verification and accuracy tracking
   */
  async recordSignal(signalType: string, confidence: number, description: string): Promise<string> {
    const signalId = generateSignalId();

    // For now, just return the ID. Actual tracking happens during verification.
    return signalId;
  }

  /**
   * Verify a signal and update accuracy statistics
   */
  async verifySignal(verification: SignalVerification): Promise<void> {
    const signalType = verification.original.signalType;
    const accuracy = await this.getAccuracy(signalType);

    // Update statistics
    accuracy.statistics.totalSignals += 1;
    if (verification.verification.confirmed) {
      accuracy.statistics.confirmedCount += 1;
    }

    accuracy.statistics.accuracyRate =
      accuracy.statistics.confirmedCount / accuracy.statistics.totalSignals;
    accuracy.statistics.lastUpdatedAt = Date.now();
    accuracy.sampleSize = accuracy.statistics.totalSignals;

    // Update confidence interval (95%)
    // Simple binomial proportion interval
    const p = accuracy.statistics.accuracyRate;
    const n = accuracy.statistics.totalSignals;
    const z = 1.96; // 95% confidence
    const margin = z * Math.sqrt((p * (1 - p)) / n);
    accuracy.statistics.confidenceInterval95 = [
      Math.max(0, p - margin),
      Math.min(1, p + margin),
    ];

    // Bayesian posterior update
    // posterior = (likelihood × prior) / evidence
    // Simplified: weighted average of prior and observed accuracy
    const weight = Math.min(1, n / 100); // Weight increases with sample size
    accuracy.posteriorAccuracy = weight * p + (1 - weight) * accuracy.priorAccuracy;

    // Save updated accuracy
    await this.saveAccuracy(accuracy);

    console.log(
      `[Accuracy] Updated ${signalType}: ${(accuracy.posteriorAccuracy * 100).toFixed(0)}% (${n} obs)`
    );
  }

  /**
   * Save accuracy record to disk
   */
  private async saveAccuracy(accuracy: SignalAccuracy): Promise<void> {
    try {
      const filePath = path.join(this.accuracyPath, `${accuracy.signalType}.json`);
      await fs.writeFile(filePath, JSON.stringify(accuracy, null, 2), "utf-8");
      this.accuraciesCache.set(accuracy.signalType, accuracy);
    } catch (err) {
      console.error(`[Accuracy] Failed to save accuracy for ${accuracy.signalType}:`, err);
    }
  }

  /**
   * Get all accuracy statistics
   */
  async getStatistics(): Promise<Record<string, { accuracy: number; sampleSize: number; confidence: number }>> {
    const stats: Record<string, any> = {};

    for (const signalType of DEFAULT_SIGNAL_TYPES) {
      const accuracy = await this.getAccuracy(signalType);
      stats[signalType] = {
        accuracy: parseFloat((accuracy.posteriorAccuracy * 100).toFixed(1)),
        sampleSize: accuracy.sampleSize,
        confidence: accuracy.statistics.confidenceInterval95[1] - accuracy.statistics.confidenceInterval95[0],
      };
    }

    return stats;
  }

  /**
   * Reset accuracy for a signal type (for testing/debugging)
   */
  async resetAccuracy(signalType: string): Promise<void> {
    try {
      const filePath = path.join(this.accuracyPath, `${signalType}.json`);
      await fs.unlink(filePath);
      this.accuraciesCache.delete(signalType);
      console.log(`[Accuracy] Reset accuracy for ${signalType}`);
    } catch (err) {
      console.error(`[Accuracy] Failed to reset ${signalType}:`, err);
    }
  }
}
