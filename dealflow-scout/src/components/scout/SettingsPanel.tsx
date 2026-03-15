"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, X, RotateCcw } from "lucide-react";

interface AppSettings {
  theme: "dark" | "light" | "system";
  autoSave: boolean;
  exportFormat: "json" | "csv" | "markdown";
  notifications: boolean;
  requestTimeoutSecs: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  autoSave: true,
  exportFormat: "json",
  notifications: true,
  requestTimeoutSecs: 300,
};

const STORAGE_KEY = "_dealflow_settings";

function applyTheme(theme: "dark" | "light" | "system") {
  // Determine the actual theme to apply
  let actualTheme: "dark" | "light" = theme === "system"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : theme;

  // Apply to document
  if (actualTheme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  // Load settings on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const loaded = JSON.parse(stored) as AppSettings;
        setSettings(loaded);
        applyTheme(loaded.theme);
      } else {
        applyTheme(DEFAULT_SETTINGS.theme);
      }
    } catch {
      // Use defaults
      applyTheme(DEFAULT_SETTINGS.theme);
    }
  }, []);

  // Save settings
  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      applyTheme(settings.theme);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // Storage full
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const handleUpdate = (key: keyof AppSettings, value: unknown) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    // Apply theme immediately for better UX
    if (key === "theme") {
      applyTheme(value as "dark" | "light" | "system");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-md glass-card rounded-lg overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[var(--accent-blue)]" />
                  <h2 className="text-lg font-bold">Settings</h2>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--bg-card)]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
                {/* Theme */}
                <div>
                  <label className="text-sm font-semibold text-[var(--text-primary)] block mb-2">
                    Theme
                  </label>
                  <select
                    value={settings.theme}
                    onChange={(e) => handleUpdate("theme", e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="system">System</option>
                  </select>
                </div>

                {/* Auto-save */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[var(--text-primary)]">
                    Auto-save Reports
                  </label>
                  <input
                    type="checkbox"
                    checked={settings.autoSave}
                    onChange={(e) => handleUpdate("autoSave", e.target.checked)}
                    className="cursor-pointer"
                  />
                </div>

                {/* Export Format */}
                <div>
                  <label className="text-sm font-semibold text-[var(--text-primary)] block mb-2">
                    Default Export Format
                  </label>
                  <select
                    value={settings.exportFormat}
                    onChange={(e) => handleUpdate("exportFormat", e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
                  >
                    <option value="json">JSON</option>
                    <option value="csv">CSV</option>
                    <option value="markdown">Markdown</option>
                  </select>
                </div>

                {/* Notifications */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[var(--text-primary)]">
                    Notifications
                  </label>
                  <input
                    type="checkbox"
                    checked={settings.notifications}
                    onChange={(e) => handleUpdate("notifications", e.target.checked)}
                    className="cursor-pointer"
                  />
                </div>

                {/* Request Timeout */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-semibold text-[var(--text-primary)]">
                      Request Timeout
                    </label>
                    <span className="text-xs text-[var(--accent-blue)] font-mono">
                      {settings.requestTimeoutSecs}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="600"
                    step="30"
                    value={settings.requestTimeoutSecs}
                    onChange={(e) => handleUpdate("requestTimeoutSecs", parseInt(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">
                    Maximum time to wait for scout completion (30s - 10min)
                  </p>
                </div>

                {/* About */}
                <div className="pt-4 border-t border-[var(--border)]">
                  <p className="text-xs text-[var(--text-muted)] mb-2">
                    <strong>DealFlow Scout v1.0</strong>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Powered by TinyFish Web Agent API
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-[var(--border)] px-6 py-4 flex items-center gap-2">
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-muted)] rounded-lg hover:bg-[var(--bg-card)] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>

                <button
                  onClick={handleSave}
                  className={`ml-auto px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    saved
                      ? "bg-[var(--accent-green)] text-white"
                      : "bg-[var(--accent-blue)] text-white hover:opacity-90"
                  }`}
                >
                  {saved ? "✓ Saved" : "Save Settings"}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/**
 * Hook to access and update settings
 */
export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSettings(JSON.parse(stored));
      }
    } catch {
      // Use defaults
    }
  }, []);

  return settings;
}

/**
 * Get the configurable request timeout from settings
 */
export function getRequestTimeout(): number {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const settings = JSON.parse(stored) as AppSettings;
      return settings.requestTimeoutSecs || DEFAULT_SETTINGS.requestTimeoutSecs;
    }
  } catch {
    // Use default
  }
  return DEFAULT_SETTINGS.requestTimeoutSecs;
}
