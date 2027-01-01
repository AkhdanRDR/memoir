import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/memoirDb';
import type { Folder, Note } from '../types/models';

const EMPTY_NOTES: Note[] = [];
const EMPTY_FOLDERS: Folder[] = [];

/**
 * Subscribes reactively to notes and folders in IndexedDB and computes
 * derived indexes (sorted unique tags, quick-access counts, and direct folder item counts).
 */
export function useMemoirData() {
  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? EMPTY_NOTES;
  const folders = useLiveQuery(() => db.folders.toArray(), []) ?? EMPTY_FOLDERS;

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const n of notes) {
      for (const t of n.tags) {
        const clean = t.trim().toLowerCase();
        if (clean) set.add(clean);
      }
    }
    return Array.from(set).sort();
  }, [notes]);

  const counts = useMemo(() => {
    let inbox = 0;
    let pinned = 0;
    let favorites = 0;
    for (const n of notes) {
      if (n.isInbox) inbox++;
      if (n.isPinned) pinned++;
      if (n.isFavorite) favorites++;
    }
    return { inbox, pinned, favorites };
  }, [notes]);

  const folderItemCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const f of folders) {
      if (f.parentId != null) {
        map.set(f.parentId, (map.get(f.parentId) ?? 0) + 1);
      }
    }
    for (const n of notes) {
      if (n.folderId != null) {
        map.set(n.folderId, (map.get(n.folderId) ?? 0) + 1);
      }
    }
    return map;
  }, [folders, notes]);

  return {
    notes,
    folders,
    allTags,
    counts,
    folderItemCounts,
  };
}
