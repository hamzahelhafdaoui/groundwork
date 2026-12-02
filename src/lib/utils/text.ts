/**
 * Character counting for short posts (configurable limit; default 280).
 *
 * Rules (documented product policy):
 * - Count Unicode grapheme clusters (user-perceived characters), not UTF-16 code units.
 * - URLs (http/https) count as a fixed 23 characters regardless of length
 *   (configurable via URL_WEIGHT), matching common short-post conventions.
 * - Leading/trailing whitespace is trimmed for the published text; internal
 *   whitespace is preserved and counted.
 * - Mentions (@handle) and hashtags (#tag) count as their grapheme length.
 */

const URL_RE = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const DEFAULT_URL_WEIGHT = 23;

export function countGraphemes(input: string): number {
  if (!input) return 0;
  // Intl.Segmenter is available in modern Node and browsers
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    let n = 0;
    for (const _ of seg.segment(input)) n += 1;
    return n;
  }
  return Array.from(input).length;
}

export function countPostCharacters(
  text: string,
  urlWeight = DEFAULT_URL_WEIGHT,
): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  let total = 0;
  let last = 0;
  const matches = trimmed.matchAll(URL_RE);
  for (const m of matches) {
    const start = m.index ?? 0;
    total += countGraphemes(trimmed.slice(last, start));
    total += urlWeight;
    last = start + m[0].length;
  }
  total += countGraphemes(trimmed.slice(last));
  return total;
}

export function extractHashtags(text: string): string[] {
  const tags = new Set<string>();
  for (const m of text.matchAll(/#([\p{L}\p{N}_]{1,64})/gu)) {
    tags.add(m[1]!.toLowerCase());
  }
  return [...tags];
}

export function extractMentions(text: string): string[] {
  const handles = new Set<string>();
  for (const m of text.matchAll(/@([a-zA-Z0-9_]{1,32})/g)) {
    handles.add(m[1]!.toLowerCase());
  }
  return [...handles];
}

/** First http(s) URL in text, if any — used for optional link previews. */
export function extractFirstUrl(text: string): string | null {
  const m = text.match(URL_RE);
  return m?.[0] ?? null;
}
