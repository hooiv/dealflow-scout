"use client";

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import type { ScoutPhase, AgentStatus, AnalysisSummary } from "@/types";
import { ScoutInput } from "@/components/scout/ScoutInput";
import { AgentGrid } from "@/components/scout/AgentGrid";
import { ResultsDashboard } from "@/components/scout/ResultsDashboard";
import { Header } from "@/components/scout/Header";
import { HistoryPanel } from "@/components/scout/HistoryPanel";
import { AnalyticsDashboard } from "@/components/scout/AnalyticsDashboard";
import { ComparisonView } from "@/components/scout/ComparisonView";
import { ApiKeyOnboarding } from "@/components/scout/ApiKeyOnboarding";
import { SettingsPanel } from "@/components/scout/SettingsPanel";
import { ToastProvider, useToast } from "@/components/scout/Toast";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import {
  saveReport,
  exportReportAsJSON,
  exportReportAsMarkdown,
  getLastExportFormat,
  saveLastExportFormat,
  type ScoutReport,
} from "@/lib/history";
import { sendScoutCompletionNotification } from "@/lib/notifications";

interface SourceMeta {
  id: string;
  name: string;
  icon: string;
  category: string;
}

function ScoutApp() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [phase, setPhase] = useState<ScoutPhase>("input");
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState<string | undefined>();
  const [agents, setAgents] = useState<Record<string, AgentStatus>>({});
  const [sourceMeta, setSourceMeta] = useState<SourceMeta[]>([]);
  const [results, setResults] = useState<Record<string, unknown>>({});
  const [analysis, setAnalysis] = useState<AnalysisSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [comparisonReports, setComparisonReports] = useState<[ScoutReport, ScoutReport] | null>(null);
  const [retryingAgents, setRetryingAgents] = useState<Set<string>>(new Set());
  const [abortConfirm, setAbortConfirm] = useState(false);

  // Check for existing API key on mount
  useEffect(() => {
    const savedKey = sessionStorage.getItem("_tinyfish_key");
    if (savedKey) {
      setApiKey(savedKey);
      setOnboarded(true);
    } else if (process.env.NEXT_PUBLIC_HAS_API_KEY === "true") {
      // Env var is set server-side
      setOnboarded(true);
    }
  }, []);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const startTimeRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { toast } = useToast();

  // Build current report object for export/save
  const currentReport = useMemo((): Omit<ScoutReport, "id"> | null => {
    if (phase !== "results" || !companyName) return null;
    const agentMap: ScoutReport["agents"] = {};
    for (const [id, agent] of Object.entries(agents)) {
      if (agent.status === "completed" || agent.status === "failed") {
        agentMap[id] = {
          sourceId: agent.sourceId,
          status: agent.status,
          result: agent.result,
          error: agent.error,
          durationMs:
            agent.startedAt && agent.completedAt
              ? agent.completedAt - agent.startedAt
              : undefined,
        };
      }
    }
    return {
      companyName,
      website,
      scoutedAt: Date.now(),
      totalTimeMs: elapsedMs,
      agents: agentMap,
      sourceMeta,
      results,
      analysis,
    };
  }, [phase, companyName, website, agents, sourceMeta, results, analysis, elapsedMs]);

  // --- Keyboard shortcuts ---
  useKeyboardShortcuts(
    useMemo(
      () => [
        {
          key: "k",
          ctrlOrMeta: true,
          handler: () => {
            if (phase === "input") inputRef.current?.focus();
          },
          description: "Focus search",
        },
        {
          key: "h",
          ctrlOrMeta: true,
          handler: () => setHistoryOpen((p) => !p),
          description: "Toggle history",
        },
        {
          key: "e",
          ctrlOrMeta: true,
          handler: () => {
            if (currentReport) handleExportMarkdown(currentReport);
          },
          description: "Export report",
        },
        {
          key: "Escape",
          handler: () => {
            if (historyOpen) {
              setHistoryOpen(false);
            } else if (phase === "scouting") {
              setAbortConfirm(true);
            }
          },
          description: "Cancel/Close",
        },
      ],
      [phase, historyOpen, currentReport] // eslint-disable-line react-hooks/exhaustive-deps
    )
  );

  // --- Core scouting ---
  const startScouting = useCallback(
    async (name: string, site?: string) => {
      setCompanyName(name);
      setWebsite(site);
      setPhase("scouting");
      setAgents({});
      setResults({});
      setAnalysis(null);
      setError(null);
      setRetryingAgents(new Set());

      const controller = new AbortController();
      abortRef.current = controller;

      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startTimeRef.current);
      }, 100);

      toast("info", `Deploying agents for ${name}...`);

      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (apiKey) headers["x-tinyfish-key"] = apiKey;

        const response = await fetch("/api/scout", {
          method: "POST",
          headers,
          body: JSON.stringify({ companyName: name, website: site }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errBody = await response.json().catch(() => ({}));
          throw new Error(
            (errBody as Record<string, string>).error || `Scout failed: ${response.status}`
          );
        }

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                handleEvent(data);
              } catch {
                // skip malformed events
              }
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          toast("warning", "Scouting cancelled.");
          setPhase("input");
          return;
        }
        console.error("Scout error:", err);
        const msg = err instanceof Error ? err.message : "An unexpected error occurred";
        setError(msg);
        toast("error", msg);
        setPhase("input");
      } finally {
        if (timerRef.current) clearInterval(timerRef.current);
        abortRef.current = null;
      }
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  function handleEvent(data: Record<string, unknown>) {
    const event = data.event as string;

    switch (event) {
      case "scout_start":
        setSourceMeta(data.sources as SourceMeta[]);
        {
          const initial: Record<string, AgentStatus> = {};
          for (const s of data.sources as SourceMeta[]) {
            initial[s.id] = { sourceId: s.id, status: "pending" };
          }
          setAgents(initial);
        }
        break;

      case "agent_start":
        setAgents((prev) => ({
          ...prev,
          [data.sourceId as string]: {
            ...prev[data.sourceId as string],
            status: "connecting",
            startedAt: Date.now(),
          },
        }));
        break;

      case "agent_streaming":
        setAgents((prev) => ({
          ...prev,
          [data.sourceId as string]: {
            ...prev[data.sourceId as string],
            status: "running",
            streamingUrl: data.streamingUrl as string,
          },
        }));
        break;

      case "agent_progress":
        setAgents((prev) => ({
          ...prev,
          [data.sourceId as string]: {
            ...prev[data.sourceId as string],
            status: "running",
            progress: data.progress as string,
          },
        }));
        break;

      case "agent_complete":
        setAgents((prev) => ({
          ...prev,
          [data.sourceId as string]: {
            ...prev[data.sourceId as string],
            status: "completed",
            result: data.result as Record<string, unknown>,
            completedAt: Date.now(),
          },
        }));
        setResults((prev) => ({
          ...prev,
          [data.sourceId as string]: data.result,
        }));
        break;

      case "agent_error":
        setAgents((prev) => ({
          ...prev,
          [data.sourceId as string]: {
            ...prev[data.sourceId as string],
            status: "failed",
            error: data.error as string,
            completedAt: Date.now(),
          },
        }));
        break;

      case "analysis_complete":
        setAnalysis(data.analysis as AnalysisSummary);
        break;

      case "scout_complete": {
        setPhase("results");
        const companyNameForNotif = (data.companyName || companyName) as string;
        const analysisData = data.analysis as AnalysisSummary | undefined;
        const score = analysisData?.overallScore ?? 0;
        toast("success", `Scout complete for ${companyNameForNotif}`);

        // Send browser notification if permission granted
        sendScoutCompletionNotification(companyNameForNotif, score);

        // Auto-save to history
        const finalElapsed = Date.now() - startTimeRef.current;
        setElapsedMs(finalElapsed);

        // We need to save after state settles — use a microtask
        setTimeout(() => {
          // Build report from latest data in the closure
          const agentMap: ScoutReport["agents"] = {};
          const allResults = data.results as Record<string, unknown> | undefined;
          const scoutAnalysis = data.analysis as AnalysisSummary | undefined;

          setAgents((currentAgents) => {
            for (const [id, agent] of Object.entries(currentAgents)) {
              if (agent.status === "completed" || agent.status === "failed") {
                agentMap[id] = {
                  sourceId: agent.sourceId,
                  status: agent.status,
                  result: agent.result,
                  error: agent.error,
                  durationMs:
                    agent.startedAt && agent.completedAt
                      ? agent.completedAt - agent.startedAt
                      : undefined,
                };
              }
            }
            return currentAgents;
          });

          setSourceMeta((currentMeta) => {
            try {
              saveReport({
                companyName: (data.companyName as string) || companyName,
                website,
                scoutedAt: Date.now(),
                totalTimeMs: finalElapsed,
                agents: agentMap,
                sourceMeta: currentMeta,
                results: allResults ?? {},
                analysis: scoutAnalysis ?? null,
              });
            } catch {
              // save failed silently
            }
            return currentMeta;
          });
        }, 100);
        break;
      }
    }
  }

  // --- Abort ---
  const handleAbort = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  // --- Retry individual agent ---
  const handleRetryAgent = useCallback(
    async (sourceId: string) => {
      setRetryingAgents((prev) => new Set(prev).add(sourceId));
      setAgents((prev) => ({
        ...prev,
        [sourceId]: {
          ...prev[sourceId],
          status: "connecting",
          error: undefined,
          progress: undefined,
          streamingUrl: undefined,
          startedAt: Date.now(),
          completedAt: undefined,
        },
      }));

      toast("info", `Retrying agent...`);

      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (apiKey) headers["x-tinyfish-key"] = apiKey;

        const response = await fetch("/api/retry-agent", {
          method: "POST",
          headers,
          body: JSON.stringify({ companyName, website, sourceId }),
        });

        if (!response.ok) throw new Error(`Retry failed: ${response.status}`);

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                handleEvent(data);
              } catch {
                // skip
              }
            }
          }
        }

        toast("success", "Agent retry completed.");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Retry failed";
        toast("error", msg);
        setAgents((prev) => ({
          ...prev,
          [sourceId]: {
            ...prev[sourceId],
            status: "failed",
            error: msg,
            completedAt: Date.now(),
          },
        }));
      } finally {
        setRetryingAgents((prev) => {
          const next = new Set(prev);
          next.delete(sourceId);
          return next;
        });
      }
    },
    [companyName, website, toast] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // --- Export handlers ---
  function buildReportForExport(): ScoutReport | null {
    if (!currentReport) return null;
    return { ...currentReport, id: `export_${Date.now()}` };
  }

  function handleExportJSON(report?: Omit<ScoutReport, "id">) {
    const r = report || currentReport;
    if (!r) return;
    saveLastExportFormat("json");
    const full: ScoutReport = { ...r, id: `export_${Date.now()}` };
    const json = exportReportAsJSON(full);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${full.companyName.toLowerCase().replace(/\s+/g, "-")}-scout.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("success", "JSON exported.");
  }

  function handleExportMarkdown(report?: Omit<ScoutReport, "id">) {
    const r = report || currentReport;
    if (!r) return;
    saveLastExportFormat("markdown");
    const full: ScoutReport = { ...r, id: `export_${Date.now()}` };
    const md = exportReportAsMarkdown(full);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${full.companyName.toLowerCase().replace(/\s+/g, "-")}-scout-report.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast("success", "Markdown report downloaded.");
  }

  async function handleCopyJSON() {
    const r = currentReport;
    if (!r) return;
    const full: ScoutReport = { ...r, id: `export_${Date.now()}` };
    try {
      await navigator.clipboard.writeText(exportReportAsJSON(full));
      toast("success", "JSON copied to clipboard.");
    } catch {
      toast("error", "Failed to copy to clipboard.");
    }
  }

  // --- Load historical report ---
  function handleLoadReport(report: ScoutReport) {
    setCompanyName(report.companyName);
    setWebsite(report.website);
    setSourceMeta(report.sourceMeta);
    setResults(report.results);
    setAnalysis(report.analysis);
    setElapsedMs(report.totalTimeMs);

    const restoredAgents: Record<string, AgentStatus> = {};
    for (const [id, agent] of Object.entries(report.agents)) {
      restoredAgents[id] = {
        sourceId: agent.sourceId,
        status: agent.status,
        result: agent.result,
        error: agent.error,
        startedAt: agent.durationMs ? Date.now() - agent.durationMs : undefined,
        completedAt: agent.durationMs ? Date.now() : undefined,
      };
    }
    setAgents(restoredAgents);
    setError(null);
    setPhase("results");
    toast("info", `Loaded report for ${report.companyName}`);
  }

  // --- Reset ---
  const reset = useCallback(() => {
    setPhase("input");
    setCompanyName("");
    setWebsite(undefined);
    setAgents({});
    setSourceMeta([]);
    setResults({});
    setAnalysis(null);
    setError(null);
    setElapsedMs(0);
    setRetryingAgents(new Set());
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  // Show onboarding if no API key
  if (!onboarded) {
    return (
      <div className="min-h-screen">
        <ApiKeyOnboarding
          onKeyValidated={(key) => {
            if (key) setApiKey(key);
            setOnboarded(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header
        phase={phase}
        companyName={companyName}
        onReset={reset}
        onOpenHistory={() => setAnalyticsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onAbort={phase === "scouting" ? handleAbort : undefined}
      />

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase transitions */}
        <AnimatePresence mode="wait">
          {phase === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <ScoutInput onSubmit={startScouting} onLoadReport={handleLoadReport} inputRef={inputRef} />
            </motion.div>
          )}

          {phase === "scouting" && (
            <motion.div
              key="scouting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <AgentGrid
                agents={agents}
                sourceMeta={sourceMeta}
                companyName={companyName}
                elapsedMs={elapsedMs}
                onRetryAgent={handleRetryAgent}
                retryingAgents={retryingAgents}
              />
            </motion.div>
          )}

          {phase === "results" && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <ResultsDashboard
                companyName={companyName}
                agents={agents}
                sourceMeta={sourceMeta}
                results={results}
                analysis={analysis}
                onNewSearch={reset}
                totalTimeMs={elapsedMs}
                onExportJSON={() => handleExportJSON()}
                onExportMarkdown={() => handleExportMarkdown()}
                onCopyJSON={handleCopyJSON}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* History Panel - kept for backward compatibility */}
      <HistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onLoadReport={handleLoadReport}
      />

      {/* Analytics Dashboard - improved version */}
      <AnalyticsDashboard
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        onLoadReport={handleLoadReport}
        onCompare={(r1, r2) => setComparisonReports([r1, r2])}
      />

      {/* Comparison View */}
      <AnimatePresence>
        {comparisonReports && (
          <ComparisonView
            report1={comparisonReports[0]}
            report2={comparisonReports[1]}
            onClose={() => setComparisonReports(null)}
          />
        )}
      </AnimatePresence>

      {/* Settings Panel */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Abort Confirmation Modal */}
      <AnimatePresence>
        {abortConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={() => setAbortConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg p-6 max-w-sm shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-[var(--accent-yellow)] flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-base">Cancel Scouting?</h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    Cancelling will stop all agents and discard any unsaved results from {companyName}.
                  </p>
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setAbortConfirm(false)}
                  className="px-4 py-2 text-sm rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] transition-colors font-medium"
                >
                  Continue Scouting
                </button>
                <button
                  onClick={() => {
                    setAbortConfirm(false);
                    handleAbort();
                  }}
                  className="px-4 py-2 text-sm rounded-lg bg-[var(--accent-yellow)]/10 text-[var(--accent-yellow)] hover:bg-[var(--accent-yellow)]/20 transition-colors font-medium"
                >
                  Cancel Scout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Home() {
  return (
    <ToastProvider>
      <ScoutApp />
    </ToastProvider>
  );
}
