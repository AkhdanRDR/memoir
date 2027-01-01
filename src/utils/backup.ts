import { db } from '../db/memoirDb';
import type { MemoirBackup } from '../types/models';

/**
 * Exports all notes, folders, and tags from IndexedDB as a downloadable JSON file.
 */
export async function exportToJSON(): Promise<void> {
  const [notes, folders, tags] = await Promise.all([
    db.notes.toArray(),
    db.folders.toArray(),
    db.tags.toArray(),
  ]);

  const payload: MemoirBackup = {
    version: 2,
    exportedAt: new Date().toISOString(),
    notes,
    folders,
    tags,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `memoir-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Atomically replaces local IndexedDB data with the contents of a Memoir JSON backup.
 * Older backups without `parentId` on folders are migrated to root (`null`).
 */
export async function importFromJSON(file: File): Promise<void> {
  const text = await file.text();
  const data = JSON.parse(text) as MemoirBackup;

  await db.transaction('rw', db.notes, db.folders, db.tags, async () => {
    await db.notes.clear();
    await db.folders.clear();
    await db.tags.clear();

    if (data.folders?.length) {
      await db.folders.bulkAdd(
        data.folders.map((folder) => ({
          ...folder,
          parentId: folder.parentId ?? null,
        }))
      );
    }
    if (data.tags?.length) await db.tags.bulkAdd(data.tags);
    if (data.notes?.length) await db.notes.bulkAdd(data.notes);
  });
}
