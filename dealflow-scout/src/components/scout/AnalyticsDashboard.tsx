"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Download,
  Copy,
} from "lucide-react";
import type { ScoutReport } from "@/lib/history";
import { getHistory, exportReportAsJSON, exportReportAsMarkdown, exportReportsAsCSV } from "@/lib/history";

interface AnalyticsDashboardProps {
  open: boolean;
  onClose: () => void;
  onLoadReport: (report: ScoutReport) => void;
  onCompare?: (report1: ScoutReport, report2: ScoutReport) => void;
}

type SortBy = "newest" | "oldest" | "score-high" | "score-low" | "name";

export function AnalyticsDashboard({
  open,
  onClose,
  onLoadReport,
  onCompare,
}: AnalyticsDashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const [selectedReports, setSelectedReports] = useState<Set<string>>(new Set());
  const [reports, setReports] = useState<ScoutReport[]>([]);

  // Load reports when opened
  useMemo(() => {
    if (open) setReports(getHistory());
  }, [open]);

  // Filter and sort
  const processed = useMemo(() => {
    let filtered = reports.filter((r) =>
      r.companyName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return b.scoutedAt - a.scoutedAt;
        case "oldest":
          return a.scoutedAt - b.scoutedAt;
        case "score-high":
          return (b.analysis?.overallScore ?? 0) - (a.analysis?.overallScore ?? 0);
        case "score-low":
          return (a.analysis?.overallScore ?? 0) - (b.analysis?.overallScore ?? 0);
        case "name":
          return a.companyName.localeCompare(b.companyName);
        default:
          return 0;
      }
    });

    return filtered;
  }, [reports, searchTerm, sortBy]);

  function toggleSelect(id: string) {
    setSelectedReports((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleCompare() {
    if (onCompare && selectedReports.size === 2) {
      const [id1, id2] = Array.from(selectedReports);
      const r1 = reports.find((r) => r.id === id1);
      const r2 = reports.find((r) => r.id === id2);
      if (r1 && r2) {
        onCompare(r1, r2);
        onClose();
      }
    }
  }

  function handleBatchDownloadJSON() {
    const selected = processed.filter((r) => selectedReports.has(r.id));
    const json = JSON.stringify(selected, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dealflow-scout-batch-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleBatchDownloadCSV() {
    const selected = processed.filter((r) => selectedReports.has(r.id));
    const csv = exportReportsAsCSV(selected);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dealflow-scout-batch-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Calculate stats
  const stats = useMemo(() => {
    const scores = processed
      .map((r) => r.analysis?.overallScore ?? 0)
      .filter((s) => s > 0);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b) / scores.length) : 0;
    const bullishCount = processed.filter(
      (r) => (r.analysis?.overallScore ?? 0) >= 70
    ).length;
    const bearishCount = processed.filter(
      (r) => (r.analysis?.overallScore ?? 0) < 40
    ).length;
    const totalTime = processed.reduce((sum, r) => sum + (r.totalTimeMs ?? 0), 0);

    return {
      total: processed.length,
      avgScore,
      bullishCount,
      bearishCount,
      totalTime: (totalTime / 1000).toFixed(1),
    };
  }, [processed]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-2xl bg-[var(--bg-secondary)] border-l border-[var(--border)] z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-bold">Scout Analytics</h2>
              <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                ✕
              </button>
            </div>

            {/* Stats Cards */}
            {processed.length > 0 && (
              <div className="grid grid-cols-4 gap-3 px-6 py-4 border-b border-[var(--border)]">
                {[
                  { label: "Total Scouts", value: stats.total, icon: "📊" },
                  { label: "Avg Score", value: `${stats.avgScore}`, icon: "⭐" },
                  { label: "Bullish 🟢", value: stats.bullishCount, icon: "📈" },
                  { label: "Bearish 🔴", value: stats.bearishCount, icon: "📉" },
                ].map((s) => (
                  <div key={s.label} className="glass-card p-3 text-center">
                    <div className="text-xl mb-1">{s.icon}</div>
                    <div className="text-2xl font-bold text-[var(--accent-blue)]">{s.value}</div>
                    <div className="text-xs text-[var(--text-muted)]">{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Search + Filter */}
            <div className="px-6 py-4 border-b border-[var(--border)] space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search companies..."
                  className="w-full pl-9 pr-4 py-2 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[var(--text-muted)]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortBy)}
                  className="flex-1 px-3 py-2 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="score-high">Highest Score</option>
                  <option value="score-low">Lowest Score</option>
                  <option value="name">Name (A-Z)</option>
                </select>
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {processed.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-6">
                  <p className="text-[var(--text-secondary)]">No scouts found</p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {processed.map((report) => (
                    <motion.div
                      key={report.id}
                      className="px-6 py-4 hover:bg-[var(--bg-card)]/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        {/* Checkbox */}
                        <input
                          type="checkbox"
                          checked={selectedReports.has(report.id)}
                          onChange={() => toggleSelect(report.id)}
                          className="mt-1 cursor-pointer"
                        />

                        {/* Content */}
                        <button
                          onClick={() => {
                            onLoadReport(report);
                            onClose();
                          }}
                          className="flex-1 text-left"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-semibold text-[var(--text-primary)]">
                              {report.companyName}
                            </h3>
                            {report.analysis && (
                              <span
                                className="text-xs font-bold px-2 py-1 rounded"
                                style={{
                                  color:
                                    report.analysis.overallScore >= 70
                                      ? "var(--accent-green)"
                                      : report.analysis.overallScore >= 40
                                      ? "var(--accent-yellow)"
                                      : "var(--accent-red)",
                                  backgroundColor:
                                    report.analysis.overallScore >= 70
                                      ? "rgba(52,211,153,0.12)"
                                      : report.analysis.overallScore >= 40
                                      ? "rgba(251,191,36,0.12)"
                                      : "rgba(248,113,113,0.12)",
                                }}
                              >
                                {report.analysis.overallScore}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mb-2">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(report.scoutedAt).toLocaleDateString()}
                            </span>
                            <span>
                              {Object.values(report.agents).filter((a) => a.status === "completed")
                                .length}/{Object.keys(report.agents).length} sources
                            </span>
                            <span>{(report.totalTimeMs / 1000).toFixed(1)}s</span>
                          </div>

                          {/* Signals preview */}
                          {report.analysis?.signals && report.analysis.signals.length > 0 && (
                            <div className="flex items-center gap-2">
                              {report.analysis.signals.slice(0, 3).map((s, i) => (
                                <span
                                  key={i}
                                  className="text-xs px-2 py-1 rounded"
                                  style={{
                                    color:
                                      s.type === "bullish"
                                        ? "var(--accent-green)"
                                        : s.type === "bearish"
                                        ? "var(--accent-red)"
                                        : "var(--text-muted)",
                                    backgroundColor:
                                      s.type === "bullish"
                                        ? "rgba(52,211,153,0.12)"
                                        : s.type === "bearish"
                                        ? "rgba(248,113,113,0.12)"
                                        : "rgba(0,0,0,0.12)",
                                  }}
                                >
                                  {s.category}
                                </span>
                              ))}
                            </div>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            {processed.length > 0 && (
              <div className="px-6 py-4 border-t border-[var(--border)] bg-[var(--bg-primary)]/50 space-y-3">
                <div className="text-xs text-[var(--text-muted)]">
                  {selectedReports.size} selected
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {selectedReports.size === 2 && onCompare && (
                    <button
                      onClick={handleCompare}
                      className="flex items-center gap-2 px-4 py-2 bg-[var(--accent-blue)] text-white text-xs rounded-lg hover:opacity-90 transition-opacity font-semibold"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      Compare Selected
                    </button>
                  )}

                  {selectedReports.size > 0 && (
                    <>
                      <button
                        onClick={handleBatchDownloadJSON}
                        className="flex items-center gap-2 px-4 py-2 bg-[var(--accent-yellow)]/10 text-[var(--accent-yellow)] text-xs rounded-lg hover:bg-[var(--accent-yellow)]/20 transition-colors border border-[var(--accent-yellow)]/20"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export JSON
                      </button>

                      <button
                        onClick={handleBatchDownloadCSV}
                        className="flex items-center gap-2 px-4 py-2 bg-[var(--accent-green)]/10 text-[var(--accent-green)] text-xs rounded-lg hover:bg-[var(--accent-green)]/20 transition-colors border border-[var(--accent-green)]/20"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>

                      <button
                        onClick={() => setSelectedReports(new Set())}
                        className="flex items-center gap-2 px-4 py-2 text-[var(--text-muted)] text-xs rounded-lg hover:bg-[var(--bg-card)] transition-colors"
                      >
                        Clear Selection
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
