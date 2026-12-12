/**
 * URL safety utilities for user- and feed-supplied external links.
 */

/**
 * Validate an external URL and allow only http(s) protocols.
 * Returns normalized URL string or null if missing/unsafe.
 */
export function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
