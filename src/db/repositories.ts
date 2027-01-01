import { db } from './memoirDb';
import type { Folder, Note } from '../types/models';
import { extractTags, extractUrl } from '../utils/parsing';

/**
 * Data-access helpers encapsulating common IndexedDB mutations.
 * Components and hooks should prefer these functions over calling `db.*` directly
 * so timestamps, tag indexing, and defaults stay consistent across the app.
 */

export interface CreateBlankNoteInput {
  folderId: number | null;
  isFavorite?: boolean;
  isPinned?: boolean;
  isInbox?: boolean;
}

/** Creates an empty note in the given folder/view and returns its generated ID. */
export async function createBlankNote({
  folderId,
  isFavorite = false,
  isPinned = false,
  isInbox = false,
}: CreateBlankNoteInput): Promise<number> {
  const now = Date.now();
  return db.notes.add({
    type: 'note',
    title: 'Quick Note',
    content: '',
    folderId,
    tags: [],
    isFavorite,
    isPinned,
    isInbox,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Persists a quick-captured text snippet as an inbox note or link.
 * Automatically detects the first HTTP(S) URL (setting `type: 'link'`, `domain`, and a `#link` tag)
 * and extracts inline `#tags`.
 */
export async function createCapturedNote(raw: string): Promise<number> {
  const { url, domain } = extractUrl(raw);
  const isLink = Boolean(url);
  const extractedTags = extractTags(raw);
  const tags = Array.from(new Set([...(isLink ? ['link'] : []), ...extractedTags]));
  const now = Date.now();

  return db.notes.add({
    type: isLink ? 'link' : 'note',
    title: raw ? (isLink ? domain || url! : raw.slice(0, 48)) : 'Quick Note',
    content: raw,
    url,
    domain,
    folderId: null,
    tags,
    isFavorite: false,
    isPinned: false,
    isInbox: true,
    createdAt: now,
    updatedAt: now,
  });
}

/** Updates a note's editable content fields and ensures every tag exists in the tag index. */
export async function saveNoteContent(
  noteId: number,
  fields: Pick<Note, 'title' | 'content' | 'tags'>
): Promise<void> {
  await db.notes.update(noteId, {
    title: fields.title,
    content: fields.content,
    tags: fields.tags,
    updatedAt: Date.now(),
  });

  for (const name of fields.tags) {
    await db.tags.put({ name }).catch(() => {});
  }
}

/** Applies a partial metadata update (pin, favorite, inbox triage, folder move). */
export async function updateNoteFields(
  noteId: number,
  changes: Partial<Note>
): Promise<void> {
  await db.notes.update(noteId, changes);
}

/** Permanently deletes a note by ID. */
export async function deleteNoteById(noteId: number): Promise<void> {
  await db.notes.delete(noteId);
}

/**
 * Adds a subfolder under `parentId` if no sibling with the same case-insensitive name exists.
 * Returns `true` when inserted, or `false` if skipped as a duplicate.
 */
export async function createFolderIfUnique(
  name: string,
  parentId: number | null,
  existingFolders: Folder[]
): Promise<boolean> {
  const trimmed = name.trim();
  if (!trimmed) return false;

  const duplicate = existingFolders.some(
    (f) =>
      (f.parentId ?? null) === parentId &&
      f.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) return false;

  await db.folders
    .add({ name: trimmed, parentId, createdAt: Date.now() })
    .catch(() => {});
  return true;
}
