# Third-Party CAPTCHA Handling Guide

## Overview

When DealFlow Scout agents try to access protected websites (Crunchbase, LinkedIn, G2, etc.), they may encounter CAPTCHA challenges that prevent data scraping. This guide explains how we handle these challenges.

## CAPTCHA Types Supported

### reCAPTCHA v2 (Checkbox)
```
Websites: Crunchbase, LinkedIn, Google News, Twitter
Characteristic: "I'm not a robot" checkbox
Handling: Manual user intervention required
```

### reCAPTCHA v3 (Invisible)
```
Websites: Many enterprise sites
Characteristic: Invisible, no user interaction
Handling: Automatic retry with improved browser emulation
```

### hCaptcha
```
Websites: G2 Reviews, some indie startups
Characteristic: Alternative to reCAPTCHA
Handling: Manual user intervention
```

### Cloudflare Challenge
```
Websites: Many sites using Cloudflare WAF
Characteristic: "Checking your browser" message
Handling: Automatic retry with wait
```

---

## How It Works

### Detection
When an agent encounters a CAPTCHA, the system:
1. Analyzes error messages and response codes
2. Identifies CAPTCHA type (reCAPTCHA v2, hCaptcha, etc.)
3. Classifies as "manual" (user solves) or "automatic" (wait and retry)

### Detection Rules
```
Error patterns that trigger detection:
- Contains "recaptcha" → reCAPTCHA detected
- Contains "hcaptcha" → hCaptcha detected
- Contains "cloudflare" → Cloudflare detected
- HTTP 403/429 → Likely CAPTCHA or rate limit
- "verify you're human" → Generic CAPTCHA
```

### User Actions

**Manual CAPTCHA (requires user action):**
1. Modal shows up with the website
2. User solves the CAPTCHA in the iframe
3. User clicks "Solved - Retry Agent"
4. Agent automatically retries

**Automatic CAPTCHA (Cloudflare/rate-limit):**
1. System detects Cloudflare or timeout
2. Waits 5-10 seconds
3. Automatically retries with better browser emulation
4. No user action needed

### Retry Strategy

```
Attempt 1: Initial request fails (hits CAPTCHA)
           ↓
Detect: Identify CAPTCHA type
           ↓
Classify: Manual or automatic?
           ↓
If Manual:
  - Show UI modal with website
  - Wait for user to solve
  - Retry (1 additional attempt)
  - If fails → Skip source
           ↓
If Automatic:
  - Wait 5-10 seconds
  - Improve browser emulation (add headers, etc.)
  - Retry with exponential backoff
  - Max 3 attempts before skip
```

---

## Configuration

### Enable/Disable CAPTCHA Handling

In `src/config/improvements.ts`:
```typescript
export const IMPROVEMENTS_CONFIG = {
  // ... other config

  captchaHandling: {
    enabled: true,
    maxManualAttempts: 2,      // User solves max 2 CAPTCHAs per source
    maxAutomaticAttempts: 3,   // System retries max 3 times
    automaticRetryWaitMs: 5000, // 5 seconds before automatic retry
    cloudflareRetryWaitMs: {
      attempt1: 5000,  // 5s
      attempt2: 10000, // 10s
      attempt3: 15000, // 15s
    }
  }
};
```

### Source-Specific Settings

Some sources are more CAPTCHA-prone. You can configure them:
```typescript
// High CAPTCHA rate - might skip early
crunchbase: { skipAfterFailure: true, maxRetries: 1 },

// Medium CAPTCHA rate
linkedin: { skipAfterFailure: false, maxRetries: 2 },

// Low CAPTCHA rate
twitter: { skipAfterFailure: false, maxRetries: 3 },
```

---

## API Events

The scout route emits these events for CAPTCHA handling:

### `agent_captcha_detected`
```javascript
{
  sourceId: "crunchbase",
  challenge: {
    type: "recaptcha-v2",
    message: "Crunchbase requires CAPTCHA verification...",
    suggestedAction: "manual",    // or "wait", "retry", "skip"
    retryable: true
  },
  targetUrl: "https://crunchbase.com/..."
}
```

### `agent_captcha_solving`
```javascript
{
  sourceId: "crunchbase",
  attemptNumber: 1,
  message: "User solving CAPTCHA..."
}
```

### `agent_captcha_retrying`
```javascript
{
  sourceId: "cloudflare",
  waitMs: 5000,
  message: "Retrying in 5s with improved browser emulation..."
}
```

### `agent_captcha_skipped`
```javascript
{
  sourceId: "crunchbase",
  reason: "Max manual attempts reached"
}
```

---

## Frontend Implementation

### Add CaptchaSolver Component

In your main app (`src/app/page.tsx`):

```typescript
import { CaptchaSolver } from "@/components/scout/CaptchaSolver";

function ScoutApp() {
  const [captchaChallenge, setCaptchaChallenge] = useState(null);
  const [captchaSolverOpen, setCaptchaSolverOpen] = useState(false);

  // Listen for CAPTCHA events
  useEffect(() => {
    if (!eventSource) return;

    const handleCaptchaDetected = (data) => {
      setCaptchaChallenge(data.challenge);
      setCaptchaSolverOpen(true);
    };

    eventSource.addEventListener("agent_captcha_detected",
      (event) => handleCaptchaDetected(JSON.parse(event.data))
    );
  }, [eventSource]);

  return (
    <>
      {/* ... rest of app ... */}

      <CaptchaSolver
        challenge={captchaChallenge}
        isVisible={captchaSolverOpen}
        onSolved={() => {
          setCaptchaSolverOpen(false);
          // Agent will automatically retry
        }}
        onSkip={() => {
          setCaptchaSolverOpen(false);
          // Skip this source and continue with others
        }}
        sourceUrl={captchaChallenge?.targetUrl}
      />
    </>
  );
}
```

### Visual Feedback

Show users what's happening:
```
┌─ CAPTCHA CHALLENGE REQUIRED ──────┐
│ Crunchbase requires verification  │
│                                   │
│ [Website preview in iframe]       │
│                                   │
│ Actions:                          │
│ [Skip Source]  [Solved - Retry]   │
└───────────────────────────────────┘
```

---

## Success Rates by Source

Based on typical CAPTCHA protection:

| Source | CAPTCHA Frequency | Solution |
|--------|------------------|----------|
| **Crunchbase** | 40-60% | Manual reCAPTCHA v2 |
| **LinkedIn** | 20-40% | Rate limit → Auto retry |
| **Google News** | 10-20% | Cloudflare → Auto wait |
| **G2 Reviews** | 5-15% | hCaptcha or rate limit |
| **Twitter/X** | 15-25% | Rate limit → Auto retry |
| **Pricing Pages** | 2-5% | Rare, usually auto-solved |

---

## Optimization Tips

### Best Practices

1. **Use stealth mode**: Browser emulation without proxy is less likely to trigger CAPTCHAs
   ```typescript
   browser_profile: "stealth"  // Better than "normal"
   ```

2. **Rotate delays**: Don't request too fast
   ```
   Queue delay: 100-200ms between agents
   Prevents timing-based detection
   ```

3. **Add realistic headers**: Mimic real browser
   ```
   User-Agent: Chrome/120.0
   Accept-Language: en-US
   ```

4. **Cache aggressively**: Skip re-scraping companies
   ```
   If cached < 1 day → Use cache (no CAPTCHA)
   If cached > 7 days → Refresh (likely CAPTCHA)
   ```

### Advanced: Reduce CAPTCHA Rate

Instead of relying on manual solving:

1. **Proxy rotation** (requires upgrade):
   ```
   Use rotating residential proxies to change IP
   Cloudflare thinks it's different users
   ```

2. **Browser automation** (requires upgrade):
   ```
   Use Playwright with Chrome
   More realistic browser behavior
   Less CAPTCHA triggering
   ```

3. **Time-based requests** (free):
   ```
   Request at off-peak hours (3-5 AM UTC)
   Less CAPTCHA enforcement
   ```

---

## Troubleshooting

### "CAPTCHA detected but user doesn't see modal"

**Solution**: Check that `CaptchaSolver` component is mounted and receiving events
```typescript
useEffect(() => {
  const handler = (ev: Event) => {
    console.log("CAPTCHA event received:", ev);
    // Make sure this fires
  };
  eventSource?.addEventListener("agent_captcha_detected", handler);
}, [eventSource]);
```

### "User solves CAPTCHA but agent still fails"

**Possible causes:**
1. CAPTCHA wasn't actually solved (user clicked Cancel)
2. New CAPTCHA appeared after solve
3. Network issue between browser and target site
4. Target site has additional anti-bot measures

**Solution:**
- Retry automatically (done)
- Show helpful message after 2 failed attempts
- Offer to skip and move to next source

### "Cloudflare keeps retrying forever"

**Solution**: Set maximum retry limit
```typescript
if (attempt >= 3) {
  // Give up on this source
  // Move to next
}
```

---

## Real-World Example

**Scenario: Scout Stripe**

```
1. Agent tries to access Crunchbase for Stripe data
   ↓
2. Gets HTTP 403 + "Please prove you're not a bot"
   ↓
3. System detects: reCAPTCHA v2
   ↓
4. Emits: agent_captcha_detected event
   ↓
5. UI shows modal with Crunchbase in iframe
   ↓
6. User solves the checkbox CAPTCHA
   ↓
7. User clicks "Solved - Retry Agent"
   ↓
8. Agent retries with same request
   ↓
9. Successfully gets Stripe funding data!
   ↓
10. Continue with other sources
```

---

## Next Steps

1. ✅ CAPTCHA detection implemented
2. ✅ Modal UI component created
3. ⏳ Test with real websites (Crunchbase, LinkedIn)
4. ⏳ Monitor success rates and tweak detection rules
5. ⏳ Consider advanced options (proxies, better browser emulation)

---

## Support

For CAPTCHA issues:
1. Check the console for detectCaptchaChallenge() logs
2. Review the challenge type (manual vs automatic)
3. Check if retryable is true
4. Consider if source supports that CAPTCHA type

See `src/lib/captcha-detection.ts` for detection logic.
