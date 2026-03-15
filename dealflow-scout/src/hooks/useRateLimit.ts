import { useEffect, useState } from "react";

interface RateLimitInfo {
  remaining: number;
  total: number;
  resetTime: Date;
}

/**
 * Track rate limit status from API responses
 */
let rateLimitCache: RateLimitInfo | null = null;

export function useRateLimit() {
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);

  useEffect(() => {
    // Check if we have cached rate limit info
    if (rateLimitCache) {
      setRateLimit(rateLimitCache);
    }

    // Set up interval to update rate limit countdown
    const interval = setInterval(() => {
      if (rateLimitCache) {
        setRateLimit({ ...rateLimitCache });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const updateRateLimit = (headers: Headers) => {
    const remaining = headers.get("x-ratelimit-remaining");
    const limit = headers.get("x-ratelimit-limit");
    const reset = headers.get("x-ratelimit-reset");

    if (remaining && limit && reset) {
      const info: RateLimitInfo = {
        remaining: parseInt(remaining),
        total: parseInt(limit),
        resetTime: new Date(parseInt(reset) * 1000),
      };
      rateLimitCache = info;
      setRateLimit(info);
    }
  };

  return { rateLimit, updateRateLimit };
}

/**
 * Format remaining time until rate limit reset
 */
export function formatResetTime(resetTime: Date): string {
  const now = new Date();
  const diff = resetTime.getTime() - now.getTime();

  if (diff <= 0) return "Ready";

  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s`;

  const mins = Math.floor(secs / 60);
  return `${mins}m`;
}
