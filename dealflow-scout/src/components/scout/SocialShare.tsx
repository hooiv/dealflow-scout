"use client";

import { Twitter, Linkedin, Mail, Link2 } from "lucide-react";
import { useState } from "react";

interface SocialShareProps {
  companyName: string;
  score: number;
}

export function SocialShare({ companyName, score }: SocialShareProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const text = `I analyzed ${companyName} with DealFlow Scout — scored ${score}/100! 🎯\n\nDeployed 6+ parallel web agents across Crunchbase, LinkedIn, Google News, G2, Twitter, and more — simultaneously. Instant intelligence dossiers powered by TinyFish.`;

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    email: `mailto:?subject=DealFlow Scout: ${companyName} (${score}/100)&body=${encodeURIComponent(text)}`,
  };

  function copyToClipboard() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-[var(--text-muted)]">Share:</span>
      <a
        href={shareLinks.twitter}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[#1DA1F2] transition-colors"
        title="Share on Twitter"
      >
        <Twitter className="w-4 h-4" />
      </a>
      <a
        href={shareLinks.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[#0A66C2] transition-colors"
        title="Share on LinkedIn"
      >
        <Linkedin className="w-4 h-4" />
      </a>
      <a
        href={shareLinks.email}
        className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--accent-yellow)] transition-colors"
        title="Share via Email"
      >
        <Mail className="w-4 h-4" />
      </a>
      <button
        onClick={copyToClipboard}
        className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--accent-blue)] transition-colors"
        title="Copy link to clipboard"
      >
        <Link2 className="w-4 h-4" />
        {copied && <span className="text-[10px] ml-1">Copied!</span>}
      </button>
    </div>
  );
}
