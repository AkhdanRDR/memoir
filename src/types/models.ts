/**
 * Core domain models stored in IndexedDB via Dexie.
 * Keep schema changes synchronized with versioned migrations in `src/db/memoirDb.ts`.
 */

/** Discriminator between plain Markdown notes and URL-backed link captures. */
export type NoteType = 'note' | 'link';

/** Hierarchical folder node supporting arbitrary nesting via `parentId`. */
export interface Folder {
  id?: number;
  name: string;
  /** Parent folder ID, or `null` when the folder lives at root (`/`). */
  parentId: number | null;
  createdAt: number;
}

/** Normalized lowercase tag record indexed for fast autocomplete and backup. */
export interface Tag {
  id?: number;
  name: string;
}

/** Primary note or captured link entity. */
export interface Note {
  id?: number;
  type: NoteType;
  title: string;
  content: string;
  url?: string;
  domain?: string;
  /** Owning folder ID, or `null` for root (`/`). */
  folderId: number | null;
  tags: string[];
  isFavorite: boolean;
  isPinned: boolean;
  /** Marks quick-captured or shared items awaiting folder triage. */
  isInbox?: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Serialized format produced by JSON export and consumed by JSON import. */
export interface MemoirBackup {
  version: number;
  exportedAt: string;
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}
