"use client";

import { motion } from "framer-motion";
import { Clock, Zap } from "lucide-react";
import type { ScoutReport } from "@/lib/history";

interface RecentScoutsProps {
  scouts: ScoutReport[];
  onLoadScout: (report: ScoutReport) => void;
}

export function RecentScouts({ scouts, onLoadScout }: RecentScoutsProps) {
  if (scouts.length === 0) return null;

  return (
    <div className="mt-12">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-4 h-4 text-[var(--accent-blue)]" />
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recent Scouts</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {scouts.slice(0, 6).map((scout, idx) => (
          <motion.button
            key={scout.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => onLoadScout(scout)}
            className="glass-card p-3 hover:border-[var(--accent-blue)] transition-colors group text-left"
          >
            <div className="truncate">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-blue)] transition-colors">
                {scout.companyName}
              </p>
              <div className="flex items-center gap-1 mt-1">
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded"
                  style={{
                    color:
                      (scout.analysis?.overallScore ?? 0) >= 70
                        ? "var(--accent-green)"
                        : (scout.analysis?.overallScore ?? 0) >= 40
                        ? "var(--accent-yellow)"
                        : "var(--accent-red)",
                    backgroundColor:
                      (scout.analysis?.overallScore ?? 0) >= 70
                        ? "rgba(52,211,153,0.12)"
                        : (scout.analysis?.overallScore ?? 0) >= 40
                        ? "rgba(251,191,36,0.12)"
                        : "rgba(248,113,113,0.12)",
                  }}
                >
                  {scout.analysis?.overallScore ?? "?"}
                </span>
                <span className="text-xs text-[var(--text-muted)] ml-auto flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {new Date(scout.scoutedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
