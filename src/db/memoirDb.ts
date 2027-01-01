import Dexie, { type Table } from 'dexie';
import type { Folder, Note, NoteType, Tag } from '../types/models';

export type { Folder, Note, NoteType, Tag };

/**
 * IndexedDB database schema for Memoir using Dexie.
 *
 * Versioning notes for contributors:
 * - Never modify an existing version block; append a new `.version(n)` with an `.upgrade()` handler.
 * - v1: Initial notes, folders (unique name), and tags.
 * - v2: Added `type`, `url`, `domain`, and `isInbox` fields for link/quick capture.
 * - v3: Replaced unique folder names with `parentId` to allow nested folders with duplicate sibling-safe names.
 */
class MemoirDatabase extends Dexie {
  notes!: Table<Note, number>;
  folders!: Table<Folder, number>;
  tags!: Table<Tag, number>;

  constructor() {
    super('MemoirDB');

    this.version(1).stores({
      notes: '++id, title, folderId, isFavorite, isPinned, updatedAt, *tags',
      folders: '++id, &name',
      tags: '++id, &name',
    });

    this.version(2)
      .stores({
        notes: '++id, type, title, url, domain, folderId, isFavorite, isPinned, isInbox, updatedAt, *tags',
        folders: '++id, &name',
        tags: '++id, &name',
      })
      .upgrade((tx) =>
        tx.table('notes').toCollection().modify((note) => {
          note.type = note.type ?? 'note';
          note.isInbox = note.isInbox ?? false;
        })
      );

    this.version(3)
      .stores({
        notes: '++id, type, title, url, domain, folderId, isFavorite, isPinned, isInbox, updatedAt, *tags',
        folders: '++id, name, parentId',
        tags: '++id, &name',
      })
      .upgrade((tx) =>
        tx.table('folders').toCollection().modify((folder) => {
          folder.parentId = folder.parentId ?? null;
        })
      );
  }
}

export const db = new MemoirDatabase();
