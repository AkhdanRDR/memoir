import { db, type Note, type Folder, type Tag } from '../db/memoirDb';

interface MemoirBackup {
  version: number;
  exportedAt: string;
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}

export async function exportToJSON() {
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

export async function importFromJSON(file: File) {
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