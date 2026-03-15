"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { AgentStatus, AnalysisSummary } from "@/types";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  BarChart3,
  Users,
  Newspaper,
  Star,
  DollarSign,
  MessageCircle,
  RotateCcw,
  Copy,
  Download,
  FileText,
} from "lucide-react";
import { SocialShare } from "./SocialShare";

interface SourceMeta {
  id: string;
  name: string;
  icon: string;
  category: string;
}

interface ResultsDashboardProps {
  companyName: string;
  agents: Record<string, AgentStatus>;
  sourceMeta: SourceMeta[];
  results: Record<string, unknown>;
  analysis: AnalysisSummary | null;
  onNewSearch: () => void;
  totalTimeMs?: number;
  onExportJSON?: () => void;
  onExportMarkdown?: () => void;
  onCopyJSON?: () => void;
}

const signalIcons = {
  bullish: TrendingUp,
  bearish: TrendingDown,
  neutral: Minus,
};

const signalColors = {
  bullish: "var(--accent-green)",
  bearish: "var(--accent-red)",
  neutral: "var(--accent-yellow)",
};

const categoryIcons: Record<string, typeof BarChart3> = {
  funding: DollarSign,
  hiring: Users,
  news: Newspaper,
  pricing: BarChart3,
  social: MessageCircle,
  regulatory: AlertTriangle,
};

export function ResultsDashboard({
  companyName,
  agents,
  sourceMeta,
  results,
  analysis,
  onNewSearch,
  totalTimeMs,
  onExportJSON,
  onExportMarkdown,
  onCopyJSON,
}: ResultsDashboardProps) {
  const [copied, setCopied] = useState(false);

  const successCount = Object.values(agents).filter(
    (a) => a.status === "completed"
  ).length;
  const failCount = Object.values(agents).filter(
    (a) => a.status === "failed"
  ).length;

  function handleCopy() {
    onCopyJSON?.();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      {/* Score banner */}
      {analysis && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-6">
            <div className="flex items-center gap-6">
              {/* Score circle */}
              <div className="relative w-24 h-24 flex-shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={
                      analysis.overallScore >= 70
                        ? "var(--accent-green)"
                        : analysis.overallScore >= 40
                        ? "var(--accent-yellow)"
                        : "var(--accent-red)"
                    }
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    initial={{
                      strokeDashoffset: 2 * Math.PI * 40,
                    }}
                    animate={{
                      strokeDashoffset:
                        2 * Math.PI * 40 * (1 - analysis.overallScore / 100),
                    }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold">
                    {analysis.overallScore}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-1">{companyName}</h2>
                <p className="text-[var(--text-secondary)] text-sm max-w-lg">
                  {analysis.recommendation}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {totalTimeMs && (
                <div className="text-center px-4">
                  <span className="text-lg font-bold text-[var(--accent-blue)]">
                    {(totalTimeMs / 1000).toFixed(1)}s
                  </span>
                  <br />
                  <span className="text-xs text-[var(--text-muted)]">Total Time</span>
                </div>
              )}
              <div className="text-center px-4">
                <div className="flex items-center gap-1 text-[var(--accent-green)]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-lg font-bold">{successCount}</span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">Sources</span>
              </div>
              {failCount > 0 && (
                <div className="text-center px-4">
                  <div className="flex items-center gap-1 text-[var(--accent-red)]">
                    <XCircle className="w-4 h-4" />
                    <span className="text-lg font-bold">{failCount}</span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">Failed</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Signals */}
      {analysis && analysis.signals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="text-lg font-semibold mb-4">Signals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {analysis.signals.map((signal, i) => {
              const Icon = signalIcons[signal.type];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="glass-card p-4 flex items-start gap-3"
                >
                  <div
                    className="mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${signalColors[signal.type]} 12%, transparent)`,
                      color: signalColors[signal.type],
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--bg-primary)] text-[var(--text-secondary)]">
                        {signal.category}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {signal.confidence}% confidence
                      </span>
                    </div>
                    <p className="text-sm">{signal.description}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Insights, Risk Factors, Opportunities */}
      {analysis && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Key Insights",
              items: analysis.keyInsights,
              color: "var(--accent-blue)",
              icon: BarChart3,
            },
            {
              title: "Risk Factors",
              items: analysis.riskFactors,
              color: "var(--accent-red)",
              icon: AlertTriangle,
            },
            {
              title: "Opportunities",
              items: analysis.opportunities,
              color: "var(--accent-green)",
              icon: TrendingUp,
            },
          ].map((section, si) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + si * 0.1 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <section.icon
                  className="w-4 h-4"
                  style={{ color: section.color }}
                />
                <h4 className="font-semibold text-sm">{section.title}</h4>
              </div>
              {section.items.length > 0 ? (
                <ul className="space-y-2">
                  {section.items.map((item, i) => (
                    <li key={i} className="flex gap-2 text-sm text-[var(--text-secondary)]">
                      <ArrowRight
                        className="w-3.5 h-3.5 mt-0.5 flex-shrink-0"
                        style={{ color: section.color }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No {section.title.toLowerCase()} identified.
                </p>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Source Results */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Source Data</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sourceMeta.map((source, i) => {
            const agent = agents[source.id];
            const result = results[source.id] as Record<string, unknown> | undefined;
            const CatIcon = categoryIcons[source.category] || BarChart3;

            return (
              <motion.div
                key={source.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="glass-card p-5"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{source.icon}</span>
                    <div>
                      <h4 className="font-semibold text-sm">{source.name}</h4>
                      <span className="text-xs text-[var(--text-muted)] capitalize flex items-center gap-1">
                        <CatIcon className="w-3 h-3" />
                        {source.category}
                      </span>
                    </div>
                  </div>
                  {agent?.status === "completed" ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-green)]" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[var(--accent-red)]" />
                  )}
                </div>

                {agent?.status === "failed" && (
                  <p className="text-xs text-[var(--accent-red)]">
                    {agent.error || "Agent failed to retrieve data."}
                  </p>
                )}

                {result && !result.error && (
                  <div className="space-y-1.5">
                    {renderSourceResult(source.category, result)}
                  </div>
                )}

                {result && result.error ? (
                  <p className="text-xs text-[var(--accent-yellow)]">
                    {String(result.error)}
                  </p>
                ) : null}

                {agent?.startedAt && agent?.completedAt && (
                  <p className="text-xs text-[var(--text-muted)] mt-3">
                    {((agent.completedAt - agent.startedAt) / 1000).toFixed(1)}s
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* New search + Export buttons */}
      <div className="flex justify-center gap-3 pt-4 pb-8 flex-wrap">
        <button
          onClick={onNewSearch}
          className="flex items-center gap-2 px-6 py-3 rounded-lg border border-[var(--border)] hover:border-[var(--accent-blue)] text-[var(--text-secondary)] hover:text-[var(--accent-blue)] transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Scout Another Company
        </button>
        {onCopyJSON && (
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-5 py-3 rounded-lg border border-[var(--border)] hover:border-[var(--accent-green)] text-[var(--text-secondary)] hover:text-[var(--accent-green)] transition-colors"
          >
            {copied ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-green)]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {copied ? "Copied!" : "Copy JSON"}
          </button>
        )}
        {onExportMarkdown && (
          <button
            onClick={onExportMarkdown}
            className="flex items-center gap-2 px-5 py-3 rounded-lg border border-[var(--border)] hover:border-[var(--accent-purple)] text-[var(--text-secondary)] hover:text-[var(--accent-purple)] transition-colors"
          >
            <FileText className="w-4 h-4" />
            Download Report
          </button>
        )}
        {onExportJSON && (
          <button
            onClick={onExportJSON}
            className="flex items-center gap-2 px-5 py-3 rounded-lg border border-[var(--border)] hover:border-[var(--accent-yellow)] text-[var(--text-secondary)] hover:text-[var(--accent-yellow)] transition-colors"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
        )}
      </div>
    </div>
  );
}

function renderSourceResult(category: string, data: Record<string, unknown>) {
  switch (category) {
    case "funding":
      return (
        <>
          {data.totalRaised && (
            <DataRow icon={<DollarSign className="w-3 h-3" />} label="Total Raised" value={data.totalRaised as string} />
          )}
          {data.lastRound && (
            <DataRow icon={<TrendingUp className="w-3 h-3" />} label="Last Round" value={`${data.lastRound}${data.lastRoundAmount ? ` — ${data.lastRoundAmount}` : ""}`} />
          )}
          {data.stage && (
            <DataRow icon={<BarChart3 className="w-3 h-3" />} label="Stage" value={data.stage as string} />
          )}
          {data.employeeCount && (
            <DataRow icon={<Users className="w-3 h-3" />} label="Employees" value={data.employeeCount as string} />
          )}
        </>
      );

    case "hiring": {
      const openings = data.totalOpenings as number | undefined;
      const roles = data.roles as Array<Record<string, string>> | undefined;
      return (
        <>
          {openings !== undefined && (
            <DataRow icon={<Users className="w-3 h-3" />} label="Open Positions" value={String(openings)} />
          )}
          {data.hiringTrend && (
            <DataRow icon={<TrendingUp className="w-3 h-3" />} label="Hiring Trend" value={data.hiringTrend as string} />
          )}
          {roles && roles.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-[var(--text-muted)] mb-1">Recent openings:</p>
              {roles.slice(0, 4).map((r, i) => (
                <p key={i} className="text-xs text-[var(--text-secondary)] truncate">
                  • {r.title}{r.location ? ` — ${r.location}` : ""}
                </p>
              ))}
              {roles.length > 4 && (
                <p className="text-xs text-[var(--text-muted)]">+{roles.length - 4} more</p>
              )}
            </div>
          )}
        </>
      );
    }

    case "news": {
      const articles = data.articles as Array<Record<string, string>> | undefined;
      return (
        <>
          {data.sentiment && (
            <DataRow icon={<Newspaper className="w-3 h-3" />} label="Sentiment" value={data.sentiment as string} />
          )}
          {articles && articles.length > 0 && (
            <div className="mt-2 space-y-2">
              {articles.slice(0, 3).map((a, i) => (
                <div key={i} className="text-xs">
                  <p className="text-[var(--text-primary)] truncate">{a.title}</p>
                  <p className="text-[var(--text-muted)]">
                    {a.source} • {a.date}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      );
    }

    case "pricing": {
      const plans = data.plans as Array<Record<string, unknown>> | undefined;
      return (
        <>
          {data.model && (
            <DataRow icon={<DollarSign className="w-3 h-3" />} label="Pricing Model" value={data.model as string} />
          )}
          {plans && plans.length > 0 && (
            <div className="mt-2 space-y-1">
              {plans.slice(0, 4).map((p, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{p.name as string}</span>
                  <span className="text-[var(--text-primary)] font-medium">{p.price as string}</span>
                </div>
              ))}
            </div>
          )}
        </>
      );
    }

    case "social": {
      if (data.overallRating) {
        return (
          <>
            <DataRow icon={<Star className="w-3 h-3" />} label="Rating" value={data.overallRating as string} />
            {data.totalReviews && (
              <DataRow icon={<MessageCircle className="w-3 h-3" />} label="Reviews" value={String(data.totalReviews)} />
            )}
            {data.topPros && Array.isArray(data.topPros) && (
              <div className="mt-2">
                <p className="text-xs text-[var(--text-muted)] mb-1">Strengths:</p>
                {(data.topPros as string[]).slice(0, 3).map((p, i) => (
                  <p key={i} className="text-xs text-[var(--accent-green)]">+ {p}</p>
                ))}
              </div>
            )}
          </>
        );
      }
      const posts = data.recentPosts as Array<Record<string, string>> | undefined;
      return (
        <>
          {data.sentiment && (
            <DataRow icon={<MessageCircle className="w-3 h-3" />} label="Sentiment" value={data.sentiment as string} />
          )}
          {posts && posts.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {posts.slice(0, 3).map((p, i) => (
                <p key={i} className="text-xs text-[var(--text-secondary)] truncate">
                  &ldquo;{p.content}&rdquo;
                </p>
              ))}
            </div>
          )}
        </>
      );
    }

    default:
      return (
        <pre className="text-xs text-[var(--text-secondary)] overflow-auto max-h-32">
          {JSON.stringify(data, null, 2)}
        </pre>
      );
  }
}

function DataRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
        {icon}
        {label}
      </span>
      <span className="text-[var(--text-primary)] font-medium">{value}</span>
    </div>
  );
}
