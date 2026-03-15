# DealFlow Scout

**Autonomous Multi-Platform Lead Intelligence Agent** powered by [TinyFish Web Agent API](https://www.tinyfish.ai)

Deploy 6 parallel web agents across Crunchbase, LinkedIn Jobs, Google News, G2 Reviews, X/Twitter, and company pricing pages — simultaneously. Get a complete intelligence dossier on any company in under 3 minutes.

## The Problem

Sales teams, BD professionals, and startup founders spend **3-5 hours per day** manually researching potential leads across dozens of websites. They visit Crunchbase for funding data, LinkedIn for hiring signals, Google News for press coverage, G2 for product reviews, and more. This is skilled labor that eats hours every single day.

## The Solution

DealFlow Scout deploys **6 autonomous TinyFish web agents in parallel** that navigate real websites, handle dynamic content, manage sessions, and extract structured data — then synthesizes everything into an actionable intelligence report with signals, risk factors, and opportunities.

### What the agents do:

| Agent | Source | Data Extracted |
|-------|--------|---------------|
| 💰 Funding | Crunchbase | Total raised, rounds, investors, valuation, stage |
| 💼 Hiring | LinkedIn Jobs | Open positions, hiring trend, key departments |
| 📰 Press | Google News | Recent articles, media sentiment |
| 💲 Pricing | Company website | Plans, pricing model, free trial availability |
| 🐦 Social | X (Twitter) | Recent posts, community sentiment |
| ⭐ Reviews | G2 Reviews | Rating, review count, pros/cons |

## How It Works

1. **Enter a company name** (and optionally their website URL)
2. **Watch 6 agents launch simultaneously** — with real-time progress, live browser previews, and streaming status updates
3. **Get a synthesized intelligence report** — overall score, bullish/bearish signals, key insights, risk factors, and opportunities

## Tech Stack

- **Runtime**: Next.js 16 (App Router, TypeScript)
- **Web Agents**: TinyFish Web Agent API (SSE streaming, parallel execution, stealth browser profiles)
- **UI**: Tailwind CSS, Framer Motion, Lucide Icons
- **Architecture**: Server-Sent Events for real-time streaming from backend to frontend

## Key Technical Features

- **Parallel agent orchestration** via `Promise.allSettled()` — all 6 agents run simultaneously
- **Real-time SSE streaming** — progress events flow from TinyFish → backend → frontend
- **Live browser previews** — embedded iframe showing agent work in real-time
- **Stealth browser profiles** — anti-detection for bot-protected sites (LinkedIn, Crunchbase, G2)
- **Proxy routing** — US residential proxies for geo-restricted content
- **Signal analysis engine** — synthesizes raw data into bullish/bearish/neutral signals with confidence scores

## Quick Start

```bash
# Install dependencies
npm install

# Set your TinyFish API key
echo "TINYFISH_API_KEY=your-key-here" > .env.local

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and enter a company name.

## Getting a TinyFish API Key

1. Sign up at [https://agent.tinyfish.ai/sign-up](https://agent.tinyfish.ai/sign-up)
2. Get 500 free steps (no credit card required)
3. Copy your API key from the dashboard
4. Add it to `.env.local`

## Architecture

```
User Input → /api/scout (SSE endpoint)
                ├── TinyFish Agent 1 (Crunchbase) ──┐
                ├── TinyFish Agent 2 (LinkedIn)   ──┤
                ├── TinyFish Agent 3 (Google News) ─┤ All parallel
                ├── TinyFish Agent 4 (Pricing)    ──┤
                ├── TinyFish Agent 5 (Twitter)    ──┤
                └── TinyFish Agent 6 (G2 Reviews) ──┘
                            │
                   Analysis Engine
                            │
                   Intelligence Report
```

## Business Value

- **Time saved**: 3-5 hours of manual research → under 3 minutes
- **Revenue model**: SaaS ($99/seat/month for sales teams)
- **Target market**: Sales teams, VCs, BD professionals, competitive intelligence
- **Cost per scan**: ~$0.24 (6 agents × $0.04/operation)

## License

MIT
