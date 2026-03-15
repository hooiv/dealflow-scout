/**
 * Fuzzy search implementation for finding reports
 * Simple but effective matching algorithm
 */

export interface SearchResult<T> {
  item: T;
  score: number;
  highlights: number[]; // character positions of matches
}

/**
 * Calculate fuzzy match score between query and text
 * Returns score from 0 to 1 (1 = perfect match)
 */
function fuzzyScore(query: string, text: string): number {
  const q = query.toLowerCase();
  const t = text.toLowerCase();

  if (q === t) return 1; // Exact match
  if (!q) return 0; // Empty query
  if (!t.includes(q)) {
    // Check if all chars are present in order
    let qIdx = 0;
    for (let i = 0; i < t.length && qIdx < q.length; i++) {
      if (t[i] === q[qIdx]) qIdx++;
    }
    if (qIdx !== q.length) return 0; // Not all chars found
  }

  const ratio = q.length / t.length;
  if (t.startsWith(q)) return 0.9 + ratio * 0.1;
  if (t.includes(" " + q)) return 0.8 + ratio * 0.1;
  if (t.includes(q)) return 0.7 + ratio * 0.1;
  return 0.5 * ratio; // Partial match with all chars in order
}

/**
 * Find character positions that match the query
 */
function findHighlights(query: string, text: string): number[] {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  const highlights: number[] = [];

  let qIdx = 0;
  for (let i = 0; i < t.length && qIdx < q.length; i++) {
    if (t[i] === q[qIdx]) {
      highlights.push(i);
      qIdx++;
    }
  }

  return highlights;
}

/**
 * Perform fuzzy search on array of items
 */
export function fuzzySearch<T>(
  query: string,
  items: T[],
  getSearchText: (item: T) => string,
  threshold = 0.3
): SearchResult<T>[] {
  if (!query) return items.map((item) => ({ item, score: 0, highlights: [] }));

  return items
    .map((item) => {
      const text = getSearchText(item);
      const score = fuzzyScore(query, text);
      const highlights = score > 0 ? findHighlights(query, text) : [];
      return { item, score, highlights };
    })
    .filter((result) => result.score >= threshold)
    .sort((a, b) => b.score - a.score);
}

/**
 * Highlight matched characters in text
 */
export function highlightMatch(text: string, highlights: number[]): string {
  const chars = text.split("");
  const highlightSet = new Set(highlights);

  return chars
    .map((char, i) => (highlightSet.has(i) ? `**${char}**` : char))
    .join("");
}
