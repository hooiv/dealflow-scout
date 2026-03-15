"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Key, Eye, EyeOff, CheckCircle2, XCircle, Loader2, ExternalLink, Shield } from "lucide-react";

interface ApiKeyOnboardingProps {
  onKeyValidated: (key: string) => void;
}

export function ApiKeyOnboarding({ onKeyValidated }: ApiKeyOnboardingProps) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);

  async function handleValidate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = apiKey.trim();

    if (!trimmed) {
      setError("Please enter your API key");
      return;
    }

    if (!trimmed.startsWith("sk-tinyfish-")) {
      setError("Invalid format. TinyFish API keys start with sk-tinyfish-");
      return;
    }

    setValidating(true);
    setError(null);

    try {
      const response = await fetch("/api/validate-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: trimmed }),
      });

      const data = await response.json();

      if (data.valid) {
        setValidated(true);
        // Save to session storage (not localStorage for security)
        sessionStorage.setItem("_tinyfish_key", trimmed);
        setTimeout(() => onKeyValidated(trimmed), 800);
      } else {
        setError(data.error || "Invalid API key");
      }
    } catch {
      setError("Could not validate key. Check your connection.");
    } finally {
      setValidating(false);
    }
  }

  function handleSkip() {
    // Allow skipping if env var is presumably set
    onKeyValidated("");
  }

  return (
    <div className="max-w-lg mx-auto mt-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center">
          <Key className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight mb-3">
          Connect your{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)]">
            TinyFish API
          </span>
        </h2>
        <p className="text-[var(--text-secondary)]">
          Enter your TinyFish API key to start deploying web agents.
        </p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        onSubmit={handleValidate}
        className="glass-card p-6 space-y-5"
      >
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-2">
            API Key
          </label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setError(null);
              }}
              placeholder="sk-tinyfish-..."
              className="w-full pl-11 pr-12 py-3 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors font-mono text-sm"
              autoFocus
              disabled={validated}
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex items-start gap-2 p-3 rounded-lg bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/20"
          >
            <XCircle className="w-4 h-4 text-[var(--accent-red)] mt-0.5 flex-shrink-0" />
            <p className="text-sm text-[var(--accent-red)]">{error}</p>
          </motion.div>
        )}

        {validated && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex items-center gap-2 p-3 rounded-lg bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/20"
          >
            <CheckCircle2 className="w-4 h-4 text-[var(--accent-green)]" />
            <p className="text-sm text-[var(--accent-green)]">API key validated! Launching DealFlow Scout...</p>
          </motion.div>
        )}

        <button
          type="submit"
          disabled={validating || validated || !apiKey.trim()}
          className="w-full py-3.5 rounded-lg bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {validating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Validating...
            </>
          ) : validated ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Connected!
            </>
          ) : (
            <>
              <Shield className="w-4 h-4" />
              Validate & Connect
            </>
          )}
        </button>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-[var(--border)]" />
          <span className="text-xs text-[var(--text-muted)]">OR</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="w-full py-3 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] text-sm hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors"
        >
          I already configured TINYFISH_API_KEY in .env.local
        </button>
      </motion.form>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6 text-center"
      >
        <a
          href="https://tinyfish.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-blue)] transition-colors"
        >
          Don&apos;t have an API key? Get one at tinyfish.ai
          <ExternalLink className="w-3 h-3" />
        </a>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-4 glass-card p-4"
      >
        <div className="flex items-start gap-2.5">
          <Shield className="w-4 h-4 text-[var(--accent-green)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-[var(--text-secondary)] font-medium mb-1">Your key is secure</p>
            <p className="text-xs text-[var(--text-muted)]">
              Keys entered here are stored only in your browser&apos;s session storage and sent
              server-side for API calls. They are never logged, persisted long-term, or shared with third parties.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
