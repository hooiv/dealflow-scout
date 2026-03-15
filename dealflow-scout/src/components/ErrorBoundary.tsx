"use client";

import { ReactNode, Component, ErrorInfo } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] p-4">
          <div className="max-w-md text-center">
            <AlertTriangle className="w-16 h-16 text-[var(--accent-red)] mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
              Oops! Something went wrong
            </h1>
            <p className="text-[var(--text-secondary)] mb-6">
              {this.state.error.message || "An unexpected error occurred"}
            </p>
            <div className="space-y-3">
              <button
                onClick={this.reset}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-[var(--accent-blue)] text-white rounded-lg hover:opacity-90 transition-opacity font-semibold"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={() => {
                  this.reset();
                  window.location.href = "/";
                }}
                className="w-full px-6 py-3 border border-[var(--border)] text-[var(--text-secondary)] rounded-lg hover:border-[var(--accent-blue)] transition-colors"
              >
                Return Home
              </button>
            </div>
            {process.env.NODE_ENV === "development" && (
              <details className="mt-8 p-4 bg-[var(--bg-card)] rounded-lg text-left">
                <summary className="cursor-pointer font-mono text-xs text-[var(--accent-red)]">
                  Error Details
                </summary>
                <pre className="mt-2 text-xs text-[var(--text-muted)] overflow-auto max-h-40">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
