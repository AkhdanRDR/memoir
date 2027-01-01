import type { Note } from '../types/models';

export type ConnectionKind = 'wikilink' | 'mdlink' | 'tag';

export interface NoteConnection {
  id: string;
  sourceId: number;
  targetId: number;
  kind: ConnectionKind;
  label: string;
}

const WIKILINK_REGEX = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g;
const MDLINK_REGEX = /\[[^\]]*\]\((?:note:|#)?([^)#\s][^)]*)\)/g;

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Extracts note-to-note connections directly from Markdown content and tags.
 *
 * Supported syntaxes:
 * - Wiki links: `[[Note Title]]` or `[[Note Title|Display text]]`
 * - Internal Markdown links: `[text](note:Note Title)` or `[text](#Note Title)`
 * - Shared tags: any two notes sharing a tag
 *
 * Duplicate edges of the same `kind` between the same pair of notes are deduplicated
 * regardless of direction.
 */
export function extractNoteConnections(notes: Note[]): NoteConnection[] {
  const titleToId = new Map<string, number>();

  for (const note of notes) {
    if (note.id == null) continue;
    const key = normalizeKey(note.title);
    if (key && !titleToId.has(key)) {
      titleToId.set(key, note.id);
    }
  }

  const connections: NoteConnection[] = [];
  const seenPairs = new Set<string>();

  const addConnection = (
    sourceId: number,
    targetId: number,
    kind: ConnectionKind,
    label: string
  ) => {
    if (sourceId === targetId) return;
    const [a, b] = sourceId < targetId ? [sourceId, targetId] : [targetId, sourceId];
    const key = `${a}-${b}-${kind}`;
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    connections.push({ id: key, sourceId, targetId, kind, label });
  };

  // 1. Direct links from Markdown content ([[WikiLink]] and [label](note:Title))
  for (const note of notes) {
    if (note.id == null || !note.content) continue;

    WIKILINK_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = WIKILINK_REGEX.exec(note.content)) !== null) {
      const rawTarget = match[1].trim();
      const targetId = titleToId.get(normalizeKey(rawTarget));
      if (targetId != null) {
        addConnection(note.id, targetId, 'wikilink', `[[${rawTarget}]]`);
      }
    }

    MDLINK_REGEX.lastIndex = 0;
    while ((match = MDLINK_REGEX.exec(note.content)) !== null) {
      const rawUrl = match[1].trim();
      if (/^https?:\/\//i.test(rawUrl) || /^mailto:/i.test(rawUrl)) continue;
      const decoded = safeDecode(rawUrl).replace(/^note:/i, '').replace(/^#/, '');
      const targetId = titleToId.get(normalizeKey(decoded));
      if (targetId != null) {
        addConnection(note.id, targetId, 'mdlink', decoded);
      }
    }
  }

  // 2. Shared tags
  const tagToNoteIds = new Map<string, number[]>();
  for (const note of notes) {
    if (note.id == null) continue;
    for (const rawTag of note.tags) {
      const tag = normalizeKey(rawTag);
      if (!tag) continue;
      const list = tagToNoteIds.get(tag) ?? [];
      if (!list.includes(note.id)) {
        list.push(note.id);
        tagToNoteIds.set(tag, list);
      }
    }
  }

  for (const [tag, noteIds] of tagToNoteIds.entries()) {
    for (let i = 0; i < noteIds.length; i++) {
      for (let j = i + 1; j < noteIds.length; j++) {
        addConnection(noteIds[i], noteIds[j], 'tag', `#${tag}`);
      }
    }
  }

  return connections;
}
