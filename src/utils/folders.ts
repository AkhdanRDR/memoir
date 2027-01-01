import type { Folder } from '../types/models';

/**
 * Returns the ancestor chain from root down to the given `folderId` (inclusive).
 * Guards against corrupted circular `parentId` references with a visited set.
 */
export function getFolderPath(folderId: number | null, folders: Folder[]): Folder[] {
  if (folderId === null) return [];
  const byId = new Map<number, Folder>();
  for (const f of folders) {
    if (f.id != null) byId.set(f.id, f);
  }

  const chain: Folder[] = [];
  const visited = new Set<number>();
  let currentId: number | null = folderId;

  while (currentId !== null && !visited.has(currentId)) {
    visited.add(currentId);
    const folder = byId.get(currentId);
    if (!folder) break;
    chain.unshift(folder);
    currentId = folder.parentId ?? null;
  }

  return chain;
}

/**
 * Returns a compact slash-separated path string such as `"work/specs"` or `""` for root.
 */
export function getFolderPathString(folderId: number | null, folders: Folder[]): string {
  const path = getFolderPath(folderId, folders);
  return path.map((f) => f.name).join('/');
}

/**
 * Returns direct child folders of `parentId` sorted alphabetically by name.
 */
export function getChildFolders(parentId: number | null, folders: Folder[]): Folder[] {
  return folders
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Returns flattened folder options with full `"Parent / Child"` labels for select dropdowns.
 */
export function getFolderOptions(folders: Folder[]): { id: number; label: string }[] {
  return folders
    .filter((f): f is Folder & { id: number } => f.id != null)
    .map((f) => ({
      id: f.id,
      label: getFolderPath(f.id, folders)
        .map((seg) => seg.name)
        .join(' / '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
