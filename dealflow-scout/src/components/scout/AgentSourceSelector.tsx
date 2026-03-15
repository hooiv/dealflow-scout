"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";

interface AgentSourceSelectorProps {
  selectedSources: Set<string>;
  onToggleSource: (sourceId: string) => void;
  allSources: Array<{ id: string; name: string; icon: string; category: string }>;
}

export function AgentSourceSelector({
  selectedSources,
  onToggleSource,
  allSources,
}: AgentSourceSelectorProps) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[var(--text-primary)] mb-3">
        Deployment Sources ({selectedSources.size}/{allSources.length})
      </label>
      <div className="grid grid-cols-2 gap-2">
        {allSources.map((source) => {
          const isSelected = selectedSources.has(source.id);
          return (
            <motion.button
              key={source.id}
              type="button"
              onClick={() => {
                // Prevent deselecting all
                if (selectedSources.size === 1 && isSelected) return;
                onToggleSource(source.id);
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`p-3 rounded-lg border transition-all ${
                isSelected
                  ? "bg-[var(--accent-blue)]/10 border-[var(--accent-blue)]/50"
                  : "bg-[var(--bg-primary)] border-[var(--border)] hover:border-[var(--accent-blue)]/30"
              }`}
            >
              <div className="flex items-start gap-2">
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-lg">{source.icon}</span>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {source.name}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{source.category}</span>
                </div>
                {isSelected && (
                  <Check className="w-4 h-4 text-[var(--accent-blue)] flex-shrink-0 mt-0.5" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
      <p className="text-xs text-[var(--text-muted)] mt-2">
        ℹ️ Select the sources you want to deploy. At least one source is required.
      </p>
    </div>
  );
}
