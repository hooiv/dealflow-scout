"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AgentStatus } from "@/types";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  Clock,
  Radio,
  X,
  RotateCcw,
} from "lucide-react";

interface SourceMeta {
  id: string;
  name: string;
  icon: string;
  category: string;
}

interface AgentGridProps {
  agents: Record<string, AgentStatus>;
  sourceMeta: SourceMeta[];
  companyName: string;
  elapsedMs: number;
  onRetryAgent?: (sourceId: string) => void;
  retryingAgents?: Set<string>;
}

const statusConfig = {
  pending: { color: "var(--text-muted)", label: "Queued", icon: Clock },
  connecting: {
    color: "var(--accent-yellow)",
    label: "Connecting",
    icon: Loader2,
  },
  running: { color: "var(--accent-blue)", label: "Scraping", icon: Radio },
  completed: {
    color: "var(--accent-green)",
    label: "Complete",
    icon: CheckCircle2,
  },
  failed: { color: "var(--accent-red)", label: "Failed", icon: XCircle },
};

export function AgentGrid({
  agents,
  sourceMeta,
  companyName,
  elapsedMs,
  onRetryAgent,
  retryingAgents,
}: AgentGridProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);

  const completed = Object.values(agents).filter(
    (a) => a.status === "completed" || a.status === "failed"
  ).length;
  const total = Object.keys(agents).length;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div>
      {/* Progress header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold">
            Scouting <span className="text-[var(--accent-blue)]">{companyName}</span>
          </h2>
          <span className="text-sm text-[var(--text-secondary)]">
            {completed}/{total} agents &middot; {(elapsedMs / 1000).toFixed(1)}s
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-green)]"
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Agent cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {sourceMeta.map((source, i) => {
            const agent = agents[source.id] || {
              sourceId: source.id,
              status: "pending" as const,
            };
            const isRetrying = retryingAgents?.has(source.id);
            const effectiveStatus = isRetrying ? "running" : agent.status;
            const config = statusConfig[effectiveStatus];
            const StatusIcon = config.icon;

            return (
              <motion.div
                key={source.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`glass-card p-5 relative overflow-hidden ${
                  effectiveStatus === "running" ? "animate-pulse-glow" : ""
                }`}
              >
                {/* Running shimmer effect */}
                {effectiveStatus === "running" && (
                  <div className="absolute inset-0 shimmer pointer-events-none" />
                )}

                <div className="relative z-10">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{source.icon}</span>
                      <div>
                        <h3 className="font-semibold text-sm">{source.name}</h3>
                        <span className="text-xs text-[var(--text-muted)] capitalize">
                          {source.category}
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs"
                      style={{
                        color: config.color,
                        backgroundColor: `color-mix(in srgb, ${config.color} 12%, transparent)`,
                      }}
                    >
                      <StatusIcon
                        className={`w-3.5 h-3.5 ${
                          effectiveStatus === "connecting" || effectiveStatus === "running"
                            ? "animate-spin"
                            : ""
                        }`}
                      />
                      {isRetrying ? "Retrying" : config.label}
                    </div>
                  </div>

                  {/* Progress text */}
                  {agent.progress && (
                    <p className="text-xs text-[var(--text-secondary)] mb-3 truncate">
                      {agent.progress}
                    </p>
                  )}

                  {/* Error text + retry button */}
                  {agent.status === "failed" && !isRetrying && (
                    <div className="mb-3">
                      <p className="text-xs text-[var(--accent-red)] truncate mb-2">
                        {agent.error}
                      </p>
                      {onRetryAgent && (
                        <button
                          onClick={() => onRetryAgent(source.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-[var(--accent-yellow)]/10 text-[var(--accent-yellow)] hover:bg-[var(--accent-yellow)]/20 border border-[var(--accent-yellow)]/20 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Retry Agent
                        </button>
                      )}
                    </div>
                  )}

                  {/* Duration */}
                  {agent.startedAt && agent.completedAt && !isRetrying && (
                    <p className="text-xs text-[var(--text-muted)]">
                      Completed in{" "}
                      {((agent.completedAt - agent.startedAt) / 1000).toFixed(1)}s
                    </p>
                  )}

                  {/* Live preview button */}
                  {agent.streamingUrl &&
                    (agent.status === "running" || isRetrying) && (
                      <button
                        onClick={() => {
                          setPreviewUrl(agent.streamingUrl!);
                          setPreviewName(source.name);
                          setPreviewLoading(true);
                        }}
                        className="mt-3 flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/20 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Watch Live
                      </button>
                    )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Live browser preview modal */}
      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-8"
            onClick={() => {
              setPreviewUrl(null);
              setPreviewLoading(true);
            }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="w-full max-w-5xl h-[80vh] glass-card overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[var(--accent-blue)] animate-pulse" />
                  <span className="text-sm font-medium">
                    Live Preview — {previewName}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setPreviewUrl(null);
                    setPreviewLoading(true);
                  }}
                  className="p-1 rounded hover:bg-[var(--bg-card-hover)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 relative bg-[var(--bg-primary)]">
                {previewLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-primary)]/50 backdrop-blur-sm">
                    <div className="text-center">
                      <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-blue)] mx-auto mb-2" />
                      <p className="text-sm text-[var(--text-secondary)]">Loading preview...</p>
                    </div>
                  </div>
                )}
                <iframe
                  src={previewUrl}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                  title="Live browser preview"
                  onLoad={() => setPreviewLoading(false)}
                  onError={() => setPreviewLoading(false)}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
