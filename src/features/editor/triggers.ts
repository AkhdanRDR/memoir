/**
 * Autocomplete trigger detection for the Markdown note editor.
 */

export type SuggestKind = 'wikilink' | 'mdlink' | 'tag';

export interface ActiveTrigger {
  kind: SuggestKind;
  query: string;
  start: number;
  end: number;
}

/**
 * Inspects text before the caret to determine whether the user is currently typing
 * a `[[WikiLink`, internal Markdown link `](note:...`, or inline `#tag`.
 */
export function detectEditorTrigger(text: string, caret: number): ActiveTrigger | null {
  const before = text.slice(0, caret);

  // 1. Wiki-link: [[... (not yet closed by ]] or newline)
  const wikiMatch = before.match(/\[\[([^\]\n]*)$/);
  if (wikiMatch) {
    return {
      kind: 'wikilink',
      query: wikiMatch[1],
      start: caret - wikiMatch[0].length,
      end: caret,
    };
  }

  // 2. Markdown internal link: [label](... (not yet closed by ) or newline)
  const mdMatch = before.match(/\]\(([^)\n]*)$/);
  if (mdMatch && !/^https?:\/\//i.test(mdMatch[1])) {
    const query = mdMatch[1].replace(/^note:/i, '');
    return {
      kind: 'mdlink',
      query,
      start: caret - mdMatch[1].length,
      end: caret,
    };
  }

  // 3. Inline tag: #word preceded by start-of-text or whitespace
  const tagMatch = before.match(/(?:^|\s)#([^\s#[\]()]*)$/);
  if (tagMatch) {
    return {
      kind: 'tag',
      query: tagMatch[1],
      start: caret - tagMatch[1].length - 1,
      end: caret,
    };
  }

  return null;
}
