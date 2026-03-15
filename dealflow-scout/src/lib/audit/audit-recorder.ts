/**
 * Score Audit Trail Recorder
 *
 * Records exactly WHY each score was calculated:
 * - Which signals contributed to the score
 * - Which data sources provided each signal
 * - All intermediate calculations
 * - Reproducibility information (version, parameters)
 *
 * Impact: Full transparency, auditability, debuggability, legal defensibility
 */

import * as fs from "fs/promises";
import * as path from "path";
import { IMPROVEMENTS_CONFIG } from "@/config/improvements";
import type {
  ScoringAuditTrail,
  SignalContribution,
  ScoreAdjustment,
  DetailedSignal,
  AnalysisSummary,
} from "@/types";

function generateAuditId(): string {
  return `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Audit Recorder: Records full scoring decision trail for reproducibility
 */
export class AuditRecorder {
  private auditPath: string;
  private currentTrail: Map<string, ScoringAuditTrail> = new Map();

  constructor(auditPath: string = IMPROVEMENTS_CONFIG.auditTrail.persistPath) {
    this.auditPath = auditPath;
  }

  /**
   * Initialize audit directory if needed
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.auditPath, { recursive: true });
    } catch (err) {
      console.error("[Audit] Failed to initialize audit directory:", err);
    }
  }

  /**
   * Start new audit trail for a scout
   */
  startAudit(companyName: string, agentResults: Record<string, unknown>): string {
    const auditId = generateAuditId();

    const trail: ScoringAuditTrail = {
      auditId,
      companyName,
      scoringVersion: IMPROVEMENTS_CONFIG.auditTrail.scoringVersion,
      scoredAt: Date.now(),

      inputs: {
        agentResults,
        selectedSources: Object.keys(agentResults),
        requestParams: {},
      },

      scoreBreakdown: {
        baseScore: 50,
        signals: [],
        adjustments: [],
        finalScore: 0,
      },

      signals: [],
      decisionPath: [],
    };

    this.currentTrail.set(auditId, trail);
    return auditId;
  }

  /**
   * Record a signal that contributed to the score
   */
  recordSignal(auditId: string, signal: SignalContribution): void {
    const trail = this.currentTrail.get(auditId);
    if (!trail) {
      console.warn(`[Audit] Could not find audit ${auditId}`);
      return;
    }

    trail.scoreBreakdown.signals.push(signal);
    trail.scoreBreakdown.finalScore += signal.scoreImpact;

    // Add to decision path for transparency
    trail.decisionPath.push(
      `${signal.category}: ${signal.signalType} (confidence: ${signal.baseConfidence} → ${signal.adjustedConfidence}, impact: ${signal.scoreImpact > 0 ? "+" : ""}${signal.scoreImpact})`
    );
  }

  /**
   * Record a score adjustment (e.g., from confidence weighting)
   */
  recordAdjustment(auditId: string, adjustment: ScoreAdjustment): void {
    const trail = this.currentTrail.get(auditId);
    if (!trail) {
      console.warn(`[Audit] Could not find audit ${auditId}`);
      return;
    }

    trail.scoreBreakdown.adjustments.push(adjustment);
    trail.scoreBreakdown.finalScore += adjustment.impactPoints;

    // Add to decision path
    trail.decisionPath.push(
      `[Adjustment] ${adjustment.reason}: ${adjustment.impactPoints > 0 ? "+" : ""}${adjustment.impactPoints}`
    );
  }

  /**
   * Finalize audit trail with final score
   */
  async finalizeAudit(auditId: string, finalScore: number, scoutId?: string): Promise<ScoringAuditTrail> {
    const trail = this.currentTrail.get(auditId);
    if (!trail) {
      throw new Error(`Could not find audit ${auditId}`);
    }

    // Finalize
    trail.scoreBreakdown.finalScore = Math.max(0, Math.min(100, finalScore)); // Clamp to 0-100
    trail.scoutId = scoutId;

    // Convert to detailed signals
    trail.signals = trail.scoreBreakdown.signals.map((signal, i) => ({
      id: `signal_${i}`,
      type: signal.signalType,
      category: signal.category,
      description: signal.description,
      confidence: signal.adjustedConfidence,
      dataQuality: signal.dataQuality,
      reproducible: signal.sourceContributions.length > 0,
    }));

    // Persist to disk
    await this.saveAudit(trail);

    // Clean up old audits (retention policy)
    await this.cleanupOldAudits();

    return trail;
  }

  /**
   * Save audit trail to disk
   */
  private async saveAudit(trail: ScoringAuditTrail): Promise<void> {
    try {
      const filePath = path.join(this.auditPath, `${trail.auditId}.json`);
      await fs.writeFile(filePath, JSON.stringify(trail, null, 2), "utf-8");
      console.log(`[Audit] Saved audit trail: ${trail.auditId} for ${trail.companyName}`);
    } catch (err) {
      console.error("[Audit] Failed to save audit trail:", err);
    }
  }

  /**
   * Retrieve audit trail by ID
   */
  async getAudit(auditId: string): Promise<ScoringAuditTrail | null> {
    try {
      const filePath = path.join(this.auditPath, `${auditId}.json`);
      const content = await fs.readFile(filePath, "utf-8");
      return JSON.parse(content);
    } catch (err) {
      if ((err as any).code !== "ENOENT") {
        console.error(`[Audit] Failed to read audit ${auditId}:`, err);
      }
      return null;
    }
  }

  /**
   * Delete old audits exceeding retention policy
   */
  private async cleanupOldAudits(): Promise<void> {
    try {
      const retentionMs = IMPROVEMENTS_CONFIG.auditTrail.retentionDays * 24 * 60 * 60 * 1000;
      const files = await fs.readdir(this.auditPath);

      for (const file of files) {
        if (!file.endsWith(".json")) continue;

        const filePath = path.join(this.auditPath, file);
        const stats = await fs.stat(filePath);
        const ageMs = Date.now() - stats.mtimeMs;

        if (ageMs > retentionMs) {
          try {
            await fs.unlink(filePath);
            console.log(`[Audit] Deleted old audit: ${file}`);
          } catch (err) {
            console.error(`[Audit] Failed to delete old audit ${file}:`, err);
          }
        }
      }
    } catch (err) {
      console.error("[Audit] Cleanup error:", err);
    }
  }

  /**
   * Generate human-readable explanation of score
   */
  static generateExplanation(trail: ScoringAuditTrail): string {
    const lines: string[] = [
      `📊 Score: ${trail.scoreBreakdown.finalScore}/${100}`,
      `🎯 Scoring Version: ${trail.scoringVersion}`,
      `⏰ Scored at: ${new Date(trail.scoredAt).toLocaleString()}`,
      "",
      "Signal Breakdown:",
    ];

    for (const signal of trail.scoreBreakdown.signals) {
      lines.push(
        `  • ${signal.signalType.toUpperCase()} - ${signal.category}: ${signal.description}`
      );
      lines.push(
        `    Confidence: ${signal.baseConfidence}% → ${signal.adjustedConfidence}% | Impact: ${signal.scoreImpact > 0 ? "+" : ""}${signal.scoreImpact}`
      );
      if (signal.dataQuality < 100) {
        lines.push(`    Data Quality: ${signal.dataQuality}% ⚠️`);
      }
    }

    if (trail.scoreBreakdown.adjustments.length > 0) {
      lines.push("", "Adjustments:");
      for (const adj of trail.scoreBreakdown.adjustments) {
        lines.push(`  • ${adj.reason}: ${adj.impactPoints > 0 ? "+" : ""}${adj.impactPoints}`);
      }
    }

    return lines.join("\n");
  }
}
