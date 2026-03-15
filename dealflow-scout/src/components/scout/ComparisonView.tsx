"use client";

import { motion } from "framer-motion";
import { X, Download, FileText } from "lucide-react";
import type { AnalysisSummary } from "@/types";
import type { ScoutReport } from "@/lib/history";
import { exportReportAsMarkdown } from "@/lib/history";

interface ComparisonViewProps {
  report1: ScoutReport;
  report2: ScoutReport;
  onClose: () => void;
}

export function ComparisonView({ report1, report2, onClose }: ComparisonViewProps) {
  function handleDownloadComparison() {
    const lines = [
      `# Comparison Report: ${report1.companyName} vs ${report2.companyName}`,
      `**Generated:** ${new Date().toLocaleString()}`,
      ``,
      `## Overview`,
      `| Metric | ${report1.companyName} | ${report2.companyName} |`,
      `|--------|${"-".repeat(report1.companyName.length)}|${"-".repeat(report2.companyName.length)}|`,
      `| Score | ${report1.analysis?.overallScore ?? "N/A"} | ${report2.analysis?.overallScore ?? "N/A"} |`,
      `| Duration | ${(report1.totalTimeMs / 1000).toFixed(1)}s | ${(report2.totalTimeMs / 1000).toFixed(1)}s |`,
      `| Sources | ${Object.values(report1.agents).filter((a) => a.status === "completed").length}/${Object.keys(report1.agents).length} | ${Object.values(report2.agents).filter((a) => a.status === "completed").length}/${Object.keys(report2.agents).length} |`,
      ``,
      `## Analysis Comparison`,
    ];

    if (report1.analysis && report2.analysis) {
      lines.push(`### ${report1.companyName}`);
      lines.push(`**Recommendation:** ${report1.analysis.recommendation}`);
      lines.push(`**Key Insights:**`);
      report1.analysis.keyInsights.forEach((i) => lines.push(`- ${i}`));
      lines.push(``);

      lines.push(`### ${report2.companyName}`);
      lines.push(`**Recommendation:** ${report2.analysis.recommendation}`);
      lines.push(`**Key Insights:**`);
      report2.analysis.keyInsights.forEach((i) => lines.push(`- ${i}`));
      lines.push(``);

      lines.push(`## Signal Comparison`);
      lines.push(`### ${report1.companyName}`);
      lines.push(`${report1.analysis.signals.map((s) => `- [${s.type.toUpperCase()}] ${s.category}: ${s.description}`).join("\n")}`);
      lines.push(``);

      lines.push(`### ${report2.companyName}`);
      lines.push(`${report2.analysis.signals.map((s) => `- [${s.type.toUpperCase()}] ${s.category}: ${s.description}`).join("\n")}`);
    }

    const md = lines.join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comparison-${report1.companyName.toLowerCase()}-vs-${report2.companyName.toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-6xl max-h-[90vh] bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-xl font-bold">
            {report1.companyName} vs {report2.companyName}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadComparison}
              className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/20 transition-colors border border-[var(--accent-purple)]/20"
            >
              <FileText className="w-4 h-4" />
              Download
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-[var(--bg-card)]">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 gap-6 p-6">
            {/* Report 1 */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold mb-4 text-[var(--accent-blue)]">
                {report1.companyName}
              </h3>

              {report1.analysis && (
                <>
                  <div className="mb-6">
                    <div className="text-5xl font-bold text-[var(--accent-blue)] mb-2">
                      {report1.analysis.overallScore}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">Overall Score</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-sm mb-2">Signals</h4>
                      <div className="space-y-1">
                        {report1.analysis.signals.slice(0, 5).map((s, i) => (
                          <div key={i} className="text-xs text-[var(--text-secondary)]">
                            <span
                              style={{
                                color:
                                  s.type === "bullish"
                                    ? "var(--accent-green)"
                                    : s.type === "bearish"
                                    ? "var(--accent-red)"
                                    : "var(--accent-yellow)",
                              }}
                            >
                              {s.type === "bullish" ? "+" : s.type === "bearish" ? "-" : "~"}
                            </span>{" "}
                            {s.category}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold text-sm mb-2">Key Insights</h4>
                      <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                        {report1.analysis.keyInsights.slice(0, 3).map((i, idx) => (
                          <li key={idx}>• {i}</li>
                        ))}
                      </ul>
                    </div>

                    {report1.analysis.riskFactors.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-sm mb-2 text-[var(--accent-red)]">
                          Risks
                        </h4>
                        <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                          {report1.analysis.riskFactors.slice(0, 2).map((r, idx) => (
                            <li key={idx}>• {r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Report 2 */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold mb-4 text-[var(--accent-green)]">
                {report2.companyName}
              </h3>

              {report2.analysis && (
                <>
                  <div className="mb-6">
                    <div className="text-5xl font-bold text-[var(--accent-green)] mb-2">
                      {report2.analysis.overallScore}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">Overall Score</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-sm mb-2">Signals</h4>
                      <div className="space-y-1">
                        {report2.analysis.signals.slice(0, 5).map((s, i) => (
                          <div key={i} className="text-xs text-[var(--text-secondary)]">
                            <span
                              style={{
                                color:
                                  s.type === "bullish"
                                    ? "var(--accent-green)"
                                    : s.type === "bearish"
                                    ? "var(--accent-red)"
                                    : "var(--accent-yellow)",
                              }}
                            >
                              {s.type === "bullish" ? "+" : s.type === "bearish" ? "-" : "~"}
                            </span>{" "}
                            {s.category}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold text-sm mb-2">Key Insights</h4>
                      <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                        {report2.analysis.keyInsights.slice(0, 3).map((i, idx) => (
                          <li key={idx}>• {i}</li>
                        ))}
                      </ul>
                    </div>

                    {report2.analysis.riskFactors.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-sm mb-2 text-[var(--accent-red)]">
                          Risks
                        </h4>
                        <ul className="text-xs text-[var(--text-secondary)] space-y-1">
                          {report2.analysis.riskFactors.slice(0, 2).map((r, idx) => (
                            <li key={idx}>• {r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
