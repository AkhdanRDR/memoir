import type { InitialCaptureState } from '../types/navigation';

/** Query parameter keys consumed by quick capture / Web Share Target integration. */
export const CAPTURE_QUERY_KEYS = [
  'capture',
  'share_title',
  'share_text',
  'share_url',
] as const;

/**
 * Extracts the first HTTP(S) URL and strips any leading `www.` from its hostname.
 * Returns an empty object when no valid URL is present.
 */
export function extractUrl(text: string): { url?: string; domain?: string } {
  const match = text.match(/https?:\/\/[^\s]+/i);
  if (!match) return {};
  try {
    const parsed = new URL(match[0]);
    return { url: parsed.href, domain: parsed.hostname.replace(/^www\./, '') };
  } catch {
    return {};
  }
}

/**
 * Extracts unique lowercase `#tag` identifiers preceded by start-of-string or whitespace.
 */
export function extractTags(text: string): string[] {
  const tags = new Set<string>();
  const regex = /(?:^|\s)#([a-zA-Z0-9_-]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    tags.add(match[1].toLowerCase());
  }
  return Array.from(tags);
}

/**
 * Splits a comma-separated tag input string into normalized, non-empty lowercase tags.
 */
export function parseTagList(rawInput: string): string[] {
  return rawInput
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Reads initial Quick Capture modal state from URL query parameters
 * (supports `?capture=1` and PWA Web Share Target parameters).
 */
export function readInitialCaptureFromUrl(search = window.location.search): InitialCaptureState {
  const params = new URLSearchParams(search);
  const shareTitle = params.get('share_title')?.trim() ?? '';
  const shareText = params.get('share_text')?.trim() ?? '';
  const shareUrl = params.get('share_url')?.trim() ?? '';

  // Deduplicate identical fields (some mobile share sheets mirror URL in both text & url).
  const sharedParts = [shareTitle, shareText, shareUrl].filter(
    (part, index, arr) => part.length > 0 && arr.indexOf(part) === index
  );
  const sharedText = sharedParts.join('\n');
  const shouldOpen = params.get('capture') === '1' || sharedText.length > 0;

  return { open: shouldOpen, text: sharedText };
}

/**
 * Removes one-shot quick-capture query parameters from the address bar via `replaceState`
 * so refreshing the page does not re-open the capture modal.
 */
export function clearCaptureQueryParams(): void {
  const params = new URLSearchParams(window.location.search);
  let changed = false;
  for (const key of CAPTURE_QUERY_KEYS) {
    if (params.has(key)) {
      params.delete(key);
      changed = true;
    }
  }
  if (!changed) return;

  const nextSearch = params.toString();
  const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
  window.history.replaceState({}, '', nextUrl);
}
