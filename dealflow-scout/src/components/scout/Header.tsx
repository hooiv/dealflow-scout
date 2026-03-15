"use client";

import { useState } from "react";
import type { ScoutPhase } from "@/types";
import { Activity, RotateCcw, Zap, History, Square, Keyboard, Settings } from "lucide-react";

interface HeaderProps {
  phase: ScoutPhase;
  companyName: string;
  onReset: () => void;
  onOpenHistory: () => void;
  onOpenSettings?: () => void;
  onAbort?: () => void;
}

export function Header({ phase, companyName, onReset, onOpenHistory, onOpenSettings, onAbort }: HeaderProps) {
  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">DealFlow Scout</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Powered by TinyFish Web Agent API
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {phase === "scouting" && (
            <>
              <div className="flex items-center gap-2 text-sm text-[var(--accent-blue)]">
                <Activity className="w-4 h-4 animate-pulse" />
                <span className="hidden sm:inline">Scouting {companyName}...</span>
              </div>
              {onAbort && (
                <button
                  onClick={onAbort}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 border border-[var(--accent-red)]/20 transition-colors"
                  title="Cancel scouting (Esc)"
                >
                  <Square className="w-3 h-3" />
                  Cancel
                </button>
              )}
            </>
          )}

          {phase === "results" && (
            <button
              onClick={onReset}
              className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--border-bright)] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              New Search
            </button>
          )}

          <button
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--border-bright)] transition-colors"
            title="Scout History (Ctrl+H)"
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">History</span>
          </button>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setShowShortcuts((p) => !p)}
              className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] transition-colors"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            {showShortcuts && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowShortcuts(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-56 glass-card p-3 z-20">
                  <h4 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                    Keyboard Shortcuts
                  </h4>
                  <div className="space-y-1.5">
                    {[
                      { keys: "Ctrl+K", action: "Focus search" },
                      { keys: "Ctrl+H", action: "Open history" },
                      { keys: "Ctrl+E", action: "Export report" },
                      { keys: "Esc", action: "Cancel / Close" },
                    ].map((s) => (
                      <div key={s.keys} className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-muted)]">{s.action}</span>
                        <kbd className="px-1.5 py-0.5 bg-[var(--bg-primary)] border border-[var(--border)] rounded text-[10px] font-mono text-[var(--text-secondary)]">
                          {s.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
