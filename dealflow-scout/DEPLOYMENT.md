# DealFlow Scout — AI-Powered Deal & Lead Intelligence

> **Autonomous multi-platform company intelligence in under 3 minutes, powered by TinyFish Web Agent API**

![Production Grade](https://img.shields.io/badge/status-production%20ready-green?style=flat)
![TypeScript](https://img.shields.io/badge/language-TypeScript-blue?style=flat)
![Next.js 16](https://img.shields.io/badge/framework-Next.js%2016-black?style=flat)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat)

## 🎯 Overview

DealFlow Scout deploys **6 parallel TinyFish web agents** across premium data sources simultaneously to build complete company intelligence dossiers:

- **💰 Funding Intelligence** (Crunchbase) — Total raised, last round, investors, valuation
- **💼 Hiring Signals** (LinkedIn Jobs) — Open positions, hiring trends, key departments
- **📰 Press Coverage** (Google News) — Recent articles, sentiment analysis
- **💲 Pricing Analysis** (Company websites) — Plans, pricing models, free trials
- **🐦 Social Sentiment** (Twitter/X) — Community discussion, engagement metrics
- **⭐ Product Reputation** (G2 Reviews) — Ratings, pros/cons, customer feedback

All agents execute **in parallel** while you watch live browser previews, then an AI engine synthesizes the raw data into **actionable signals, risk factors, and investment scores**.

## ✨ Key Features

### 👥 Core Capabilities
- ✅ **6+ Live Web Agent Sources** — Real-time data from Crunchbase, LinkedIn, Google News, G2, Twitter, pricing pages
- ✅ **Live Browser Preview** — Watch agents scrape websites in real-time via streaming iframes
- ✅ **AI-Powered Analysis** — Synthesized signals (bullish/bearish/neutral) with confidence scores
- ✅ **Side-by-Side Comparison** — Compare any two companies analyzed in your history

### 📊 Intelligence & Analytics
- ✅ **Scout Analytics Dashboard** — View all historical scouts with real-time stats and filtering
- ✅ **Advanced Filtering** — Sort by score, date, success rate; search with fuzzy matching
- ✅ **Batch Operations** — Select multiple companies and export as JSON/CSV

### 💾 Data & Export
- ✅ **Multi-Format Export** — JSON, CSV, Markdown, and detailed reports
- ✅ **Batch Export** — Download multiple reports at once
- ✅ **Auto-Save History** — All scouts automatically saved to localStorage (50 reports max)
- ✅ **Copy to Clipboard** — Instantly copy any report as JSON

### 🚀 Advanced Features
- ✅ **Retry Failed Agents** — Per-agent retry button (seamless error recovery)
- ✅ **Abort Scouting** — Cancel any running scout with one click (Esc key)
- ✅ **Smart URL Detection** — Auto-fill company website URLs with ML-powered suggestions
- ✅ **Social Sharing** — Share reports on Twitter, LinkedIn, or via email
- ✅ **Keyboard Shortcuts** — Ctrl+K (search), Ctrl+H (history), Ctrl+E (export), Esc (cancel)
- ✅ **Toast Notifications** — Real-time feedback on all operations
- ✅ **Settings Panel** — Customize theme, export format, notifications

### 🛡️ Production-Grade
- ✅ **Error Boundary** — Graceful crash recovery with detailed debug info
- ✅ **Rate Limiting** — 5 scouts/minute per IP with HTTP 429 responses
- ✅ **Input Sanitization** — XSS protection, URL validation, length limits
- ✅ **Client-Side Logging** — Event tracking for debugging and analytics
- ✅ **Mobile Responsive** — Fully optimized for all screen sizes
- ✅ **SEO & OG Tags** — Proper metadata, structured data (schema.org)
- ✅ **Performance Optimized** — Async/await streams, optimized animations, smart caching

## 🏗️ Architecture

### Frontend Stack
- **Next.js 16 App Router** — Modern React with SSR
- **TypeScript** — Type-safe development
- **Tailwind CSS v4** — Utility-first styling
- **Framer Motion** — Smooth animations
- **Lucide React** — Icon library

### Backend
- **Node.js** — Server-side agent orchestration
- **Server-Sent Events (SSE)** — Real-time streaming updates
- **TinyFish Web Agent API** — Multi-source parallel execution

### Data Flow
```
User Input
    ↓
[Scout API Route] (validates, rate-limits, sanitizes)
    ↓
[Parallel Agent Execution] (6 TinyFish agents simultaneously)
    ├─ Agent 1: Crunchbase Funding
    ├─ Agent 2: LinkedIn Hiring
    ├─ Agent 3: Google News Press
    ├─ Agent 4: Pricing Pages
    ├─ Agent 5: Twitter/X Social
    └─ Agent 6: G2 Reviews
    ↓
[AI Analysis Engine] (signal synthesis, scoring)
    ↓
[Real-Time Streaming] (SSE updates to frontend)
    ↓
[Results Dashboard] (scores, signals, insights)
    ↓
[History Storage] (localStorage auto-save)
```

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+**
- **TinyFish API Key** ([Get it here](https://tinyfish.ai))

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd dealflow-scout

# Install dependencies
npm install

# Create .env.local with your API key
echo "TINYFISH_API_KEY=sk-tinyfish-xxxxx" > .env.local

# Start development server
npm run dev

# Open http://localhost:3000
```

### Build for Production

```bash
npm run build
npm run start
```

## 📦 Deployment

### Deploy to Vercel (Recommended)

```bash
vercel deploy
```

Then set the `TINYFISH_API_KEY` environment variable in Vercel Dashboard.

### Deploy to Other Platforms

This app runs on any Node.js 18+ hosting (AWS, GCP, Azure, Railway, etc.). Ensure:
- Environment variable: `TINYFISH_API_KEY`
- Node runtime: 18+
- Memory: 512MB+ (for parallel agent execution)
- Timeout: 5+ minutes for API route

## 🎮 Usage

### Scout a Company
1. Enter company name (e.g., "Stripe", "Vercel", "Notion")
2. Optionally add website URL (auto-filled with smart detection)
3. Click "Launch Scout Agents"
4. Watch 6 agents scrape data in parallel
5. View synthesized results with scores and recommendations

### Compare Companies
1. Scout 2+ companies
2. Open **Scout Analytics** (History button)
3. Select 2 reports with checkboxes
4. Click **"Compare Selected"**
5. View side-by-side analysis

### Export Data
- **JSON** — Full structured report
- **CSV** — Spreadsheet-ready metrics
- **Markdown** — Formatted report with all details
- **Batch Export** — Multiple reports at once

### Keyboard Shortcuts
- `Ctrl+K` — Focus search input
- `Ctrl+H` — Open Scout Analytics
- `Ctrl+E` — Export current report
- `Esc` — Cancel scouting or close panels

## 🔧 Configuration

### Environment Variables
```bash
TINYFISH_API_KEY=sk-tinyfish-xxxxx    # Required: TinyFish API credentials
NODE_ENV=production                    # Set to 'production' for deployment
```

### Advanced Settings (In-App)
- **Theme** — Dark/Light/System
- **Auto-save** — Enable/disable localStorage saving
- **Export Format** — Default export format (JSON/CSV/Markdown)
- **Notifications** — Enable/disable toast notifications

## 📊 Performance

| Metric | Performance |
|--------|-------------|
| **Page Load** | ~1.5s |
| **Scout Execution** | ~60-180s (depends on site complexity) |
| **Parallel Agents** | 6 simultaneously |
| **Results Processing** | <500ms |
| **Mobile FCP** | <2.5s |

## 🔒 Security

- ✅ **Input Sanitization** — XSS/HTML injection prevention
- ✅ **URL Validation** — Only http/https URLs allowed
- ✅ **Rate Limiting** — 5 scouts/min per IP
- ✅ **API Key Protection** — Never exposed to frontend
- ✅ **localStorage Only** — No server-side data persistence
- ✅ **Error Boundary** — Safe error handling without data leaks

## 🐛 Debugging

### Development Logging
All events are logged in `localStorage`:
```javascript
// In browser console:
JSON.parse(localStorage.getItem("_dealflow_logs"))
```

### Error Details
On error, click "Error Details" to see full stack trace (dev mode only).

## 📝 API Reference

### POST `/api/scout`
Scout a company across all 6 sources.

**Request:**
```json
{
  "companyName": "Stripe",
  "website": "https://stripe.com"
}
```

**Response:** Server-Sent Events stream with live updates

**Rate Limit:** 5 scouts/minute per IP

### POST `/api/validate-key`
Validate a TinyFish API key.

**Request:**
```json
{
  "apiKey": "sk-tinyfish-xxxxx"
}
```

**Response:**
```json
{
  "valid": true
}
```

### POST `/api/retry-agent`
Retry a single failed agent.

**Request:**
```json
{
  "companyName": "Stripe",
  "website": "https://stripe.com",
  "sourceId": "crunchbase"
}
```

**Response:** Server-Sent Events stream with agent updates

## 🎓 Learning Resources

- [TinyFish Documentation](https://docs.tinyfish.ai)
- [TinyFish Cookbook](https://github.com/tinyfish-ai/cookbook)
- [Next.js App Router Guide](https://nextjs.org/docs/app)
- [Server-Sent Events MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)

## 📄 License

MIT License — See LICENSE file for details

## 🙋 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussion**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Email**: hello@dealflow-scout.com

---

**Built for the TinyFish $2M Pre-Accelerator Hackathon**

Deploy on Vercel: [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fyour-repo&env=TINYFISH_API_KEY)
