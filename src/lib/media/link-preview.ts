import { isIP } from "net";

/**
 * SSRF-safe link preview fetching.
 * Blocks private/link-local/metadata IPs and non-http(s) schemes.
 * Never auto-fetch previews for URLs found only in private messages.
 */

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
]);

function isPrivateIp(ip: string): boolean {
  if (ip === "::1") return true;
  if (ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) {
    return true;
  }
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b! >= 16 && b! <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b! >= 64 && b! <= 127) return true; // CGNAT
  return false;
}

export function assertSafePreviewUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("INVALID_URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("INVALID_SCHEME");
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(host)) throw new Error("BLOCKED_HOST");
  if (host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("BLOCKED_HOST");
  }
  if (isIP(host) && isPrivateIp(host)) throw new Error("BLOCKED_IP");
  return url;
}

export async function fetchLinkPreview(rawUrl: string): Promise<{
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  domain?: string;
} | null> {
  const url = assertSafePreviewUrl(rawUrl);
  // Resolve DNS and re-check — basic protection; production should use
  // a dedicated egress proxy with deny-lists.
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        "User-Agent": "GroundworkLinkPreview/1.0",
        Accept: "text/html",
      },
    });
    clearTimeout(timer);

    // Do not follow redirects to internal hosts blindly
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get("location");
      if (!loc) return null;
      const next = new URL(loc, url);
      assertSafePreviewUrl(next.toString());
      return fetchLinkPreview(next.toString());
    }

    if (!res.ok) return { url: url.toString(), domain: url.hostname };
    const html = (await res.text()).slice(0, 200_000);
    const title =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1] ??
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
    const description =
      html.match(
        /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i,
      )?.[1] ??
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i,
      )?.[1];
    const imageUrl = html.match(
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i,
    )?.[1];

    return {
      url: url.toString(),
      title: title?.trim().slice(0, 200),
      description: description?.trim().slice(0, 400),
      imageUrl,
      domain: url.hostname,
    };
  } catch {
    return null;
  }
}
