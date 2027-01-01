import { useMemo, useState } from 'react';
import type { Folder, Note } from '../types/models';
import type { ViewLocation } from '../types/navigation';
import { getChildFolders, getFolderPath } from '../utils/folders';

/**
 * Manages sidebar directory navigation, search filtering, breadcrumb derivation,
 * and the scope label displayed by the Idea Board.
 */
export function useFolderNavigation(notes: Note[], folders: Folder[]) {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState<ViewLocation>({ kind: 'folder', folderId: null });

  const currentFolderId = location.kind === 'folder' ? location.folderId : null;
  const trimmedQuery = query.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const breadcrumbs = useMemo(
    () => (location.kind === 'folder' ? getFolderPath(location.folderId, folders) : []),
    [location, folders]
  );

  const parentFolderId = useMemo(() => {
    if (location.kind !== 'folder' || location.folderId === null) return null;
    if (breadcrumbs.length <= 1) return null;
    return breadcrumbs[breadcrumbs.length - 2].id ?? null;
  }, [location, breadcrumbs]);

  const childFolders = useMemo(
    () =>
      !isSearching && location.kind === 'folder'
        ? getChildFolders(location.folderId, folders)
        : [],
    [isSearching, location, folders]
  );

  const visibleNotes = useMemo(() => {
    const byPinnedThenRecent = (a: Note, b: Note) =>
      Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt;

    if (isSearching) {
      return notes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(trimmedQuery) ||
            n.content.toLowerCase().includes(trimmedQuery) ||
            n.tags.some((t) => t.includes(trimmedQuery))
        )
        .sort(byPinnedThenRecent);
    }

    if (location.kind === 'inbox') {
      return notes.filter((n) => n.isInbox).sort(byPinnedThenRecent);
    }
    if (location.kind === 'pinned') {
      return notes.filter((n) => n.isPinned).sort((a, b) => b.updatedAt - a.updatedAt);
    }
    if (location.kind === 'favorites') {
      return notes.filter((n) => n.isFavorite).sort(byPinnedThenRecent);
    }

    return notes
      .filter((n) => (n.folderId ?? null) === location.folderId)
      .sort(byPinnedThenRecent);
  }, [notes, isSearching, trimmedQuery, location]);

  const boardScopeLabel = useMemo(() => {
    if (isSearching) return 'Search';
    if (location.kind === 'inbox') return 'Inbox';
    if (location.kind === 'pinned') return 'Pinned';
    if (location.kind === 'favorites') return 'Favorites';
    if (location.folderId === null) return 'Root';
    return breadcrumbs[breadcrumbs.length - 1]?.name ?? 'Folder';
  }, [isSearching, location, breadcrumbs]);

  const showPathHint = isSearching || location.kind !== 'folder';

  function navigateTo(nextLocation: ViewLocation) {
    setQuery('');
    setLocation(nextLocation);
  }

  return {
    query,
    setQuery,
    location,
    setLocation,
    navigateTo,
    currentFolderId,
    isSearching,
    breadcrumbs,
    parentFolderId,
    childFolders,
    visibleNotes,
    boardScopeLabel,
    showPathHint,
  };
}
