/**
 * Smart URL suggestion based on company name
 * Suggests common domain patterns
 */
export function suggestCompanyUrl(companyName: string): string {
  const domain = companyName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, "");

  if (!domain) return "";

  // Check if it's a known company with a standard domain
  const commonCompanies: Record<string, string> = {
    vercel: "https://vercel.com",
    stripe: "https://stripe.com",
    notion: "https://notion.so",
    linear: "https://linear.app",
    github: "https://github.com",
    gitlab: "https://gitlab.com",
    figma: "https://figma.com",
    slack: "https://slack.com",
    asana: "https://asana.com",
    monday: "https://monday.com",
    jira: "https://atlassian.com/software/jira",
    zapier: "https://zapier.com",
    amplitude: "https://amplitude.com",
    mixpanel: "https://mixpanel.com",
    intercom: "https://intercom.com",
    hubspot: "https://hubspot.com",
    salesforce: "https://salesforce.com",
    crunchbase: "https://crunchbase.com",
    producthunt: "https://producthunt.com",
    angel: "https://angel.co",
  };

  if (commonCompanies[domain]) {
    return commonCompanies[domain];
  }

  // Try common TLDs in order
  const tlds = ["com", "io", "ai", "co", "app"];
  for (const tld of tlds) {
    const url = `https://${domain}.${tld}`;
    // In real implementation, you'd check if domain exists
    // For now, just suggest the .com
    if (tld === "com") return url;
  }

  return `https://${domain}.com`;
}

/**
 * Validate if a URL is valid before submitting
 */
export function isValidUrl(url: string): boolean {
  if (!url) return true; // Optional field
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Generate social share links
 */
export function generateShareUrls(
  companyName: string,
  score: number,
  appUrl: string = "https://dealflow-scout.vercel.app"
) {
  const text = `I just analyzed ${companyName} with DealFlow Scout - scored ${score}/100! 🎯 Check out the 6+ parallel web agents analyzing companies in real-time.`;
  const encodedText = encodeURIComponent(text);

  return {
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${appUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${appUrl}`,
    email: `mailto:?subject=DealFlow Scout Analysis: ${companyName}&body=${encodedText}`,
  };
}
