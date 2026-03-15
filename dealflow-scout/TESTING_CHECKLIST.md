# Bot Protection & Interactions: Testing Checklist

## Pre-Deployment Testing

### Setup ✓
- [ ] reCAPTCHA keys obtained from Google Admin Console
- [ ] `.env.local` has `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`
- [ ] `.env.local` has `RECAPTCHA_SECRET_KEY` (server only)
- [ ] App rebuilds successfully: `npm run build`
- [ ] No TypeScript errors
- [ ] Dev server starts: `npm run dev`

### Input Validation

#### Company Name Validation
- [ ] Empty input → "Company name is required"
- [ ] "A" (1 char) → "Company name must be at least 2 characters"
- [ ] 101+ character string → "Company name must be less than 100 characters"
- [ ] "Stripe" → Accepted ✓
- [ ] "Stripe & Co" → Accepted ✓
- [ ] "Stripe-Inc" → Accepted ✓
- [ ] "Company<script>" → "Company name contains invalid characters"
- [ ] "Company'; DROP TABLE--" → Rejected
- [ ] "Test@Company#" → "Company name contains invalid characters"

#### Website URL Validation
- [ ] Empty input → Allowed (optional) ✓
- [ ] "not-a-url" → "Invalid website URL format"
- [ ] "http://localhost" → "Website URL cannot be a private network"
- [ ] "http://127.0.0.1" → "Website URL cannot be a private network"
- [ ] "http://192.168.1.1" → "Website URL cannot be a private network"
- [ ] "http://10.0.0.1" → "Website URL cannot be a private network"
- [ ] "https://stripe.com" → Accepted ✓
- [ ] "https://www.vercel.com" → Accepted (normalized) ✓

### Rate Limiting

#### Submission Limits
- [ ] Submit form 1st time → Success ✓
- [ ] Submit form 2nd time (within 1 min) → Success ✓
- [ ] Submit form 3rd time (within 1 min) → Success ✓
- [ ] Submit form 4th time (within 1 min) → Blocked "Too many requests"
- [ ] Wait until 1-minute window passes
- [ ] Submit again → Success ✓ (counter reset)

#### Hourly Limits
- [ ] Submit 10 times within 1 hour → Success for all
- [ ] Submit 11th time → Blocked "Rate limit exceeded"
- [ ] Wait until 1 hour passes
- [ ] Submit again → Success ✓

#### Cooldown Period
- [ ] Submit 1st form → Success
- [ ] Try to submit 2nd form immediately → Allowed after 2s cooldown
- [ ] Check: each submission has ~2s gap

### reCAPTCHA Verification

#### Token Generation
- [ ] Form submits → Calls `executeRecaptcha()`
- [ ] Console shows: `[reCAPTCHA] Token generated for action: submit_scout`
- [ ] API call to `/api/verify-captcha` happens
- [ ] Response includes `score` field

#### Score Handling
- [ ] Legitimate human submission → Score 0.7-1.0 → Accepted
- [ ] Normal bot → Score 0.3-0.7 → Accepted
- [ ] Obvious bot → Score 0.0-0.3 → Blocked "Bot detection triggered"

#### Error Handling
- [ ] CAPTCHA key not configured → Falls back to allow
- [ ] Network timeout on verification → Graceful error message
- [ ] Google API returns error → Logs to console, shows error

### User Feedback

#### Real-Time Validation
- [ ] Type "A" in company name → Show error immediately
- [ ] Type company name → Error clears
- [ ] Type invalid website → Show error immediately
- [ ] Delete invalid website → Error clears

#### Error Messages
- [ ] All validation errors show error icon
- [ ] Messages are clear and helpful
- [ ] Color scheme: red for errors, orange for warnings
- [ ] Errors positioned below input field

#### Loading States
- [ ] During CAPTCHA verification → Button shows "Verifying..." + spinner
- [ ] Form inputs disabled during verification
- [ ] Submit button disabled during verification
- [ ] After verification completes → Normal state restored

#### Rate Limit Messaging
- [ ] Rate limit error shows "requests this minute" count
- [ ] Example: "Too many requests. Wait 23s (2/3 requests this minute)"
- [ ] Error appears in prominent red box at top of form

### Edge Cases

#### Rapid Submission
- [ ] User double-clicks submit button
- [ ] Only one submission happens (rate limit prevents 2nd)
- [ ] Clear feedback: "Too many requests"

#### Form Refresh During Submission
- [ ] Start submission
- [ ] Refresh page during CAPTCHA verification
- [ ] No duplicate submission recorded
- [ ] Fresh state after reload

#### Multiple Browser Tabs
- [ ] Submit in Tab 1 → Success
- [ ] Submit in Tab 2 immediately → Respects rate limit from Tab 1
- [ ] Verification: localStorage is shared between tabs

#### Network Failures
- [ ] Disconnect internet → Offline error handling
- [ ] Reconnect → Can resubmit
- [ ] CAPTCHA verification timeout → Clear error message
- [ ] No indefinite "Loading..." state

### Performance Metrics

#### Page Load
- [ ] reCAPTCHA script loads in background (no blocking)
- [ ] Page interactive < 3 seconds
- [ ] Console shows expected initialization logs

#### Form Submission
- [ ] Validation: < 10ms
- [ ] CAPTCHA generation: ~500ms
- [ ] Total submission time: < 1 second

### Accessibility

#### Keyboard Navigation
- [ ] Tab through company name input → Focused
- [ ] Tab through website input → Focused
- [ ] Tab to submit button → Focused (can press Enter)
- [ ] Tab through error messages → Read by screen reader

#### Screen Reader Compatibility
- [ ] Error messages announced to screen reader
- [ ] Input labels are properly associated
- [ ] Alert boxes (rate limit) are announced as alerts

### Security Tests

#### XSS Prevention
- [ ] Input: `<img src=x onerror=alert('xss')>`
- [ ] Result: Rejected with "invalid characters"
- [ ] No JavaScript executed

#### SQL Injection Prevention
- [ ] Input: `'; DROP TABLE companies;--`
- [ ] Result: Rejected as suspicious
- [ ] No SQL executed

#### Bot Patterns
- [ ] Rapid submissions from same IP → Rate limited
- [ ] Identical submissions → Duplicate detected (log)
- [ ] Gibberish input → Flagged as suspicious

### Monitoring

#### Log Output
- [ ] Check console for validation logs
- [ ] Check for CAPTCHA verification logs
- [ ] Check for rate limit logs
- [ ] Verify no sensitive data in logs

#### Error Tracking
- [ ] Failed CAPTCHA attempts logged
- [ ] Validation failures tracked
- [ ] Rate limit violations counted
- [ ] No duplicate error logs

---

## Deployment Checklist

### Before Production
- [ ] All tests above pass
- [ ] No console errors in Chrome DevTools
- [ ] No console errors in Firefox
- [ ] No console errors in Safari
- [ ] Mobile testing passed (iOS Safari, Chrome Android)
- [ ] reCAPTCHA keys are production keys
- [ ] Domain is registered in reCAPTCHA Console
- [ ] Performance metrics acceptable (<1s submission)
- [ ] Accessibility check with screen reader

### Post-Deployment
- [ ] Monitor error tracking (Sentry, Rollbar, etc.)
- [ ] Check reCAPTCHA analytics dashboard
- [ ] Monitor rate limit violations
- [ ] Check for abuse patterns in logs
- [ ] Verify no increase in failed scouts
- [ ] Get user feedback on form experience

---

## Troubleshooting

### CAPTCHA Not Loading
```
Console shows: [reCAPTCHA] Script loaded successfully
If not showing:
1. Check .env.local for NEXT_PUBLIC_RECAPTCHA_SITE_KEY
2. Verify domain is added in Google reCAPTCHA Console
3. Hard refresh (Ctrl+Shift+R)
4. Check browser console for network errors
```

### Rate Limit Too Strict
```
Adjust in src/components/scout/ScoutInput.tsx:
rateLimiterRef.current = new RateLimiter("scout", {
  maxRequestsPerMinute: 5,    // Increase from 3
  maxRequestsPerHour: 20,      // Increase from 10
```

### Validation Errors for Valid Input
```
Check pattern in src/lib/validation.ts:
const validPattern = /^[a-zA-Z0-9\s\-\.&']+$/;
Add any needed characters to this regex
```

### CAPTCHA Blocking Legitimate Users
```
Lower threshold in src/lib/recaptcha.ts:
if (score < 0.2) return BLOCKED;  // Lower from 0.3
```

---

**Testing Status**: Ready for deployment after all items checked ✓
