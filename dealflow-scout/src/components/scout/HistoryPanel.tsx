"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  History,
  Trash2,
  ArrowRight,
  Clock,
  X,
  Download,
  Search,
  Copy,
  FileText,
  AlertTriangle,
} from "lucide-react";
import type { ScoutReport } from "@/lib/history";
import { getHistory, deleteReport, clearHistory, exportReportAsJSON, exportReportAsMarkdown } from "@/lib/history";

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
  onLoadReport: (report: ScoutReport) => void;
}

export function HistoryPanel({ open, onClose, onLoadReport }: HistoryPanelProps) {
  const [reports, setReports] = useState<ScoutReport[]>([]);
  const [filter, setFilter] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [clearConfirm, setClearConfirm] = useState(false);

  useEffect(() => {
    if (open) {
      setReports(getHistory());
    }
  }, [open]);

  const filtered = filter
    ? reports.filter((r) =>
        r.companyName.toLowerCase().includes(filter.toLowerCase())
      )
    : reports;

  function handleDelete(id: string) {
    deleteReport(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
    setDeleteConfirm(null);
  }

  function handleClearAll() {
    clearHistory();
    setReports([]);
    setClearConfirm(false);
  }

  function handleExport(report: ScoutReport) {
    const json = exportReportAsJSON(report);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dealflow-scout-${report.companyName.toLowerCase().replace(/\s+/g, "-")}-${new Date(report.scoutedAt).toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleCopyJSON(report: ScoutReport) {
    try {
      await navigator.clipboard.writeText(exportReportAsJSON(report));
      setCopiedId(report.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard API may be blocked
    }
  }

  function handleDownloadMarkdown(report: ScoutReport) {
    const md = exportReportAsMarkdown(report);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.companyName.toLowerCase().replace(/\s+/g, "-")}-scout-report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function formatTime(ms: number) {
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function formatDate(ts: number) {
    const d = new Date(ts);
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[var(--bg-secondary)] border-l border-[var(--border)] z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-[var(--accent-blue)]" />
                <h2 className="font-semibold">Scout History</h2>
                <span className="text-xs text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-[var(--bg-card)]">
                  {reports.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {reports.length > 0 && (
                  <button
                    onClick={() => setClearConfirm(true)}
                    className="text-xs text-[var(--accent-red)] hover:text-[var(--accent-red)]/80 px-2 py-1 rounded"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search */}
            {reports.length > 3 && (
              <div className="px-5 py-3 border-b border-[var(--border)]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter by company..."
                    className="w-full pl-9 pr-3 py-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)]"
                  />
                </div>
              </div>
            )}

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-8">
                  <History className="w-10 h-10 text-[var(--text-muted)] mb-3" />
                  <p className="text-sm text-[var(--text-secondary)]">
                    {reports.length === 0
                      ? "No scouts yet. Start by searching a company."
                      : "No results match your filter."}
                  </p>
                </div>
              ) : (
                <div className="p-3 space-y-2">
                  {filtered.map((report) => {
                    const successCount = Object.values(report.agents).filter(
                      (a) => a.status === "completed"
                    ).length;
                    const totalAgents = Object.keys(report.agents).length;

                    return (
                      <motion.div
                        key={report.id}
                        layout
                        className="glass-card p-4 group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-sm truncate">
                                {report.companyName}
                              </h3>
                              {report.analysis && (
                                <span
                                  className="text-xs font-bold px-1.5 py-0.5 rounded"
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
                            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDate(report.scoutedAt)}
                              </span>
                              <span>
                                {successCount}/{totalAgents} sources
                              </span>
                              <span>{formatTime(report.totalTimeMs)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleCopyJSON(report)}
                              className="p-1.5 rounded hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--accent-blue)]"
                              title="Copy JSON"
                            >
                              {copiedId === report.id ? (
                                <span className="text-[var(--accent-green)] text-[10px]">Copied</span>
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDownloadMarkdown(report)}
                              className="p-1.5 rounded hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--accent-purple)]"
                              title="Download Markdown"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleExport(report)}
                              className="p-1.5 rounded hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--accent-blue)]"
                              title="Export JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(report.id)}
                              className="p-1.5 rounded hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--accent-red)]"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                onLoadReport(report);
                                onClose();
                              }}
                              className="p-1.5 rounded hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--accent-green)]"
                              title="View Report"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>

          {/* Delete Confirmation Modal */}
          <AnimatePresence>
            {deleteConfirm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl"
                onClick={() => setDeleteConfirm(null)}
              >
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.95 }}
                  className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg p-4 max-w-sm shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-[var(--accent-red)] flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm">Delete Report?</h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        This action cannot be undone. The report will be permanently deleted.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleDelete(deleteConfirm)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clear All Confirmation Modal */}
          <AnimatePresence>
            {clearConfirm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl"
                onClick={() => setClearConfirm(false)}
              >
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.95 }}
                  className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg p-4 max-w-sm shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-[var(--accent-red)] flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm">Clear All Reports?</h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        This will permanently delete all {reports.length} scout reports. This action cannot be undone.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setClearConfirm(false)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleClearAll}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
