/**
 * Pure string helpers for cursor-aware insertion into textareas.
 */

export interface InsertionResult {
  nextText: string;
  nextCaret: number;
}

/**
 * Inserts a snippet (`- [ ] ` or `#`) at the current selection range,
 * automatically adding a leading newline or space when adjacent to text.
 */
export function insertQuickCaptureSnippet(
  text: string,
  start: number,
  end: number,
  snippet: string
): InsertionResult {
  const before = text.slice(0, start);
  const needsNewline = start > 0 && !/\s$/.test(before) && snippet === '- [ ] ';
  const needsSpace = start > 0 && !/\s$/.test(before) && snippet === '#';
  const inserted = `${needsNewline ? '\n' : ''}${needsSpace ? ' ' : ''}${snippet}`;

  return {
    nextText: before + inserted + text.slice(end),
    nextCaret: start + inserted.length,
  };
}

/**
 * Replaces the `[start, end)` range in a note body with `insertion`,
 * optionally swallowing an already-present closing delimiter (`]]` or `)`).
 */
export function replaceRange(
  text: string,
  start: number,
  end: number,
  insertion: string,
  closingDelimiter?: string
): InsertionResult {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const trimmedAfter =
    closingDelimiter && after.startsWith(closingDelimiter)
      ? after.slice(closingDelimiter.length)
      : after;

  return {
    nextText: `${before}${insertion}${trimmedAfter}`,
    nextCaret: before.length + insertion.length,
  };
}
