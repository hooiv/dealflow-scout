import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import "./globals.css";

export const metadata: Metadata = {
  title: "DealFlow Scout — AI-Powered Deal & Lead Intelligence",
  description:
    "Deploy parallel web agents to build complete intelligence dossiers on any company in under 3 minutes. Analyze funding, hiring, press, pricing, social, and reviews simultaneously.",
  keywords: [
    "lead intelligence",
    "company research",
    "web agent API",
    "deal flow",
    "competitive analysis",
    "TinyFish",
  ],
  authors: [{ name: "DealFlow Scout" }],
  openGraph: {
    title: "DealFlow Scout — AI-Powered Deal & Lead Intelligence",
    description:
      "Multip parallel web agents across Crunchbase, LinkedIn, Google News, G2, and more.",
    url: "https://dealflow-scout.vercel.app",
    siteName: "DealFlow Scout",
    images: [
      {
        url: "https://dealflow-scout.vercel.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "DealFlow Scout",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DealFlow Scout — AI-Powered Deal & Lead Intelligence",
    description: "Deploy web agents to analyze companies instantly.",
    images: ["https://dealflow-scout.vercel.app/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0a0a0f" />
        <meta name="google-site-verification" content="" />
        <link rel="icon" type="image/x-icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='75' font-size='75' fill='%234f7cff'>⚡</text></svg>" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "DealFlow Scout",
            description:
              "AI-powered deal and lead intelligence platform using TinyFish web agents",
            url: "https://dealflow-scout.vercel.app",
            applicationCategory: "BusinessApplication",
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
          })}
        </script>
      </head>
      <body className="min-h-screen antialiased">
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
