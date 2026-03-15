"use client";

import { useState, type RefObject, useEffect } from "react";
import { Search, Globe, ArrowRight, Sparkles, Zap } from "lucide-react";
import { suggestCompanyUrl } from "@/lib/company-utils";
import { getHistory, type ScoutReport } from "@/lib/history";
import { RecentScouts } from "./RecentScouts";

interface ScoutInputProps {
  onSubmit: (companyName: string, website?: string) => void;
  onLoadReport?: (report: ScoutReport) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function ScoutInput({ onSubmit, onLoadReport, inputRef }: ScoutInputProps) {
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState("");
  const [suggestedUrl, setSuggestedUrl] = useState("");
  const [recentScouts, setRecentScouts] = useState<ScoutReport[]>([]);

  // Load recent scouts on mount
  useEffect(() => {
    try {
      const history = getHistory();
      setRecentScouts(history.slice(0, 6));
    } catch {
      // Failed to load history
    }
  }, []);

  // Auto-suggest URL when company name changes
  useEffect(() => {
    if (companyName.trim()) {
      const suggested = suggestCompanyUrl(companyName);
      setSuggestedUrl(suggested);
      if (!website) {
        setWebsite(suggested);
      }
    } else {
      setSuggestedUrl("");
    }
  }, [companyName]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!companyName.trim()) {
      return;
    }

    onSubmit(companyName.trim(), website.trim() || undefined);
  }

  const examples = [
    { name: "Vercel", website: "https://vercel.com" },
    { name: "Stripe", website: "https://stripe.com" },
    { name: "Notion", website: "https://notion.so" },
    { name: "Linear", website: "https://linear.app" },
  ];

  return (
    <div className="max-w-2xl mx-auto mt-16">
      {/* Hero */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent-blue)]/10 border border-[var(--accent-blue)]/20 text-[var(--accent-blue)] text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          6 Parallel Web Agents
        </div>
        <h2 className="text-4xl font-bold tracking-tight mb-4">
          Complete company intelligence
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)]">
            in under 3 minutes
          </span>
        </h2>
        <p className="text-[var(--text-secondary)] text-lg">
          Deploy autonomous web agents across Crunchbase, LinkedIn, Google News,
          G2 Reviews and more — simultaneously.
        </p>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="glass-card p-6 space-y-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-2">
              Company Name *
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
              <input
                type="text"
                ref={inputRef}
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                }}
                placeholder="e.g. Stripe, Vercel, Notion..."
                className={`w-full pl-11 pr-4 py-3 bg-[var(--bg-primary)] border rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors border-[var(--border)] focus:border-[var(--accent-blue)]`}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-2">
              Website URL{" "}
              <span className="text-[var(--text-muted)]">(optional — for pricing analysis)</span>
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={website}
                onChange={(e) => {
                  setWebsite(e.target.value);
                }}
                placeholder={suggestedUrl || "https://example.com"}
                className={`w-full pl-11 pr-4 py-3 bg-[var(--bg-primary)] border rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors border-[var(--border)] focus:border-[var(--accent-blue)]`}
              />
              {suggestedUrl && !website && (
                <button
                  type="button"
                  onClick={() => setWebsite(suggestedUrl)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--accent-blue)] hover:underline font-medium"
                >
                  Use {suggestedUrl.replace("https://", "")}
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={!companyName.trim()}
            className="w-full py-3.5 rounded-lg bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Launch Scout Agents
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </form>

      {/* Quick examples */}
      <div className="mt-6 text-center">
        <p className="text-xs text-[var(--text-muted)] mb-3">Try an example:</p>
        <div className="flex gap-2 justify-center flex-wrap">
          {examples.map((ex) => (
            <button
              key={ex.name}
              onClick={() => {
                setCompanyName(ex.name);
                setWebsite(ex.website);
              }}
              className="px-3 py-1.5 text-xs rounded-full border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors"
            >
              {ex.name}
            </button>
          ))}
        </div>
      </div>

      {/* Feature highlights */}
      <div className="mt-16 grid grid-cols-3 gap-4">
        {[
          {
            icon: "🔍",
            title: "6+ Live Sources",
            desc: "Crunchbase, LinkedIn, Google News, G2, Twitter, pricing pages",
          },
          {
            icon: "⚡",
            title: "Parallel Execution",
            desc: "All agents run simultaneously via TinyFish infrastructure",
          },
          {
            icon: "🧠",
            title: "AI Analysis",
            desc: "Synthesized signals, risk factors, and actionable insights",
          },
        ].map((f) => (
          <div key={f.title} className="glass-card p-4 text-center">
            <div className="text-2xl mb-2">{f.icon}</div>
            <h3 className="text-sm font-semibold mb-1">{f.title}</h3>
            <p className="text-xs text-[var(--text-muted)]">{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Recent scouts */}
      {onLoadReport && <RecentScouts scouts={recentScouts} onLoadScout={onLoadReport} />}
    </div>
  );
}
