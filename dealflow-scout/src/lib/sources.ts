import type { AgentSource } from "@/types";

export function buildSources(companyName: string, website?: string): AgentSource[] {
  const safeName = encodeURIComponent(companyName);
  const sources: AgentSource[] = [];

  // 1. Crunchbase - Funding & company data
  sources.push({
    id: "crunchbase",
    name: "Crunchbase",
    icon: "💰",
    url: `https://www.crunchbase.com/textsearch?q=${safeName}`,
    goal: `Search for "${companyName}" and navigate to their company profile page. Extract the following data as JSON:
{
  "companyName": "official name",
  "description": "short description",
  "totalRaised": "total funding amount",
  "lastRound": "last funding round type (e.g. Series A)",
  "lastRoundAmount": "last round amount",
  "lastRoundDate": "last round date",
  "investors": ["list of known investors"],
  "valuation": "valuation if available",
  "stage": "company stage",
  "foundedYear": "year founded",
  "employeeCount": "employee count range",
  "headquarters": "HQ location"
}
If the company is not found, return {"error": "Company not found on Crunchbase"}.`,
    category: "funding",
    browserProfile: "stealth",
  });

  // 2. LinkedIn Jobs - Hiring signals
  sources.push({
    id: "linkedin-jobs",
    name: "LinkedIn Jobs",
    icon: "💼",
    url: `https://www.linkedin.com/jobs/search/?keywords=${safeName}&location=&geoId=&trk=public_jobs_jobs-search-bar_search-submit&position=1&pageNum=0`,
    goal: `Find job listings for "${companyName}". Extract up to 10 open positions. Return JSON:
{
  "totalOpenings": number,
  "roles": [{"title": "...", "location": "...", "department": "...", "posted": "..."}],
  "hiringTrend": "aggressive" | "moderate" | "stable",
  "keyDepartments": ["engineering", "sales", etc.]
}
Scroll through results to count. If no jobs found, return {"totalOpenings": 0, "roles": [], "hiringTrend": "stable"}.`,
    category: "hiring",
    browserProfile: "stealth",
  });

  // 3. Google News - Recent press coverage
  sources.push({
    id: "google-news",
    name: "Google News",
    icon: "📰",
    url: `https://www.google.com/search?q=${safeName}+company&tbm=nws&tbs=qdr:m`,
    goal: `Extract the latest news articles about "${companyName}" from the search results. Return JSON:
{
  "articles": [
    {"title": "...", "source": "publication name", "date": "...", "url": "...", "summary": "1-2 sentence summary"}
  ],
  "sentiment": "positive" | "neutral" | "negative" | "mixed"
}
Extract up to 8 articles. Determine overall sentiment from headlines and snippets.`,
    category: "news",
    browserProfile: "lite",
  });

  // 4. Company website - Pricing intelligence
  if (website) {
    sources.push({
      id: "pricing",
      name: "Pricing Page",
      icon: "💲",
      url: website,
      goal: `Navigate to "${companyName}"'s pricing page. Look for links like "Pricing", "Plans", "Packages" in the navigation. Extract:
{
  "plans": [{"name": "plan name", "price": "$XX/mo", "features": ["feature1", "feature2"], "interval": "monthly/yearly"}],
  "model": "subscription/usage-based/freemium/enterprise/other",
  "freeTrialAvailable": true/false,
  "currency": "USD"
}
If no pricing page exists, try common paths like /pricing, /plans, /packages. If nothing found, return {"error": "No public pricing found"}.`,
      category: "pricing",
      browserProfile: "lite",
    });
  }

  // 5. Twitter/X - Social presence & sentiment
  sources.push({
    id: "twitter",
    name: "X (Twitter)",
    icon: "🐦",
    url: `https://x.com/search?q=${safeName}&src=typed_query&f=live`,
    goal: `Search for recent posts about "${companyName}" on X/Twitter. Extract:
{
  "recentPosts": [{"content": "tweet text", "date": "relative date", "engagement": "likes/retweets count"}],
  "sentiment": "positive/negative/neutral/mixed",
  "trending_topics": ["topics being discussed about the company"]
}
Extract up to 6 recent posts. Assess overall community sentiment.`,
    category: "social",
    browserProfile: "stealth",
  });

  // 6. G2/Capterra Reviews - Product reputation
  sources.push({
    id: "g2-reviews",
    name: "G2 Reviews",
    icon: "⭐",
    url: `https://www.g2.com/search?query=${safeName}`,
    goal: `Search for "${companyName}" on G2. Navigate to their product page if found. Extract:
{
  "overallRating": "X.X/5",
  "totalReviews": number,
  "satisfactionScore": "percentage",
  "topPros": ["strength 1", "strength 2"],
  "topCons": ["weakness 1", "weakness 2"],
  "recentReviews": [{"rating": "X/5", "title": "...", "snippet": "...", "date": "..."}],
  "categoryRanking": "their position in their category"
}
If not found on G2, return {"error": "Company not found on G2"}.`,
    category: "social",
    browserProfile: "stealth",
  });

  return sources;
}
