import { ChevronRight, FolderPlus } from 'lucide-react';
import type { Folder } from '../../types/models';
import type { ViewLocation } from '../../types/navigation';

interface FolderBreadcrumbProps {
  location: ViewLocation;
  isSearching: boolean;
  breadcrumbs: Folder[];
  resultCount: number;
  currentFolderId: number | null;
  onSelectLocation: (location: ViewLocation) => void;
  onAddFolder: () => void;
}

/**
 * Displays the active directory breadcrumb path, virtual view label, or search result count,
 * alongside the action button to create a folder inside the current directory.
 */
export function FolderBreadcrumb({
  location,
  isSearching,
  breadcrumbs,
  resultCount,
  currentFolderId,
  onSelectLocation,
  onAddFolder,
}: FolderBreadcrumbProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-base/40 px-3 py-1.5">
      {isSearching ? (
        <div className="hud-label truncate text-accent-blue">
          SEARCH · {resultCount}
        </div>
      ) : location.kind === 'folder' ? (
        <nav
          aria-label="Folder path"
          className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto font-mono text-[11px]"
        >
          <button
            onClick={() => onSelectLocation({ kind: 'folder', folderId: null })}
            className={`shrink-0 cursor-pointer rounded px-1 py-0.5 transition hover:bg-bg-elevated ${
              location.folderId === null
                ? 'font-semibold text-text-primary'
                : 'text-text-muted hover:text-text-primary'
            }`}
            title="Root folder"
          >
            /
          </button>
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={crumb.id} className="flex min-w-0 shrink-0 items-center gap-0.5">
                <ChevronRight size={11} className="shrink-0 text-text-muted/70" />
                <button
                  onClick={() =>
                    crumb.id != null &&
                    onSelectLocation({ kind: 'folder', folderId: crumb.id })
                  }
                  className={`max-w-[110px] cursor-pointer truncate rounded px-1 py-0.5 transition hover:bg-bg-elevated ${
                    isLast
                      ? 'font-semibold text-text-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                  title={crumb.name}
                >
                  {crumb.name}
                </button>
              </span>
            );
          })}
        </nav>
      ) : (
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={() => onSelectLocation({ kind: 'folder', folderId: null })}
            className="cursor-pointer rounded px-1 py-0.5 font-mono text-[11px] text-text-muted transition hover:bg-bg-elevated hover:text-text-primary"
            title="Back to root folder"
          >
            /
          </button>
          <ChevronRight size={11} className="text-text-muted/70" />
          <span className="hud-label truncate text-text-primary">
            {location.kind} · {resultCount}
          </span>
        </div>
      )}

      {!isSearching && location.kind === 'folder' && (
        <button
          onClick={onAddFolder}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[5px] text-text-muted transition hover:bg-bg-elevated hover:text-accent-blue"
          title={currentFolderId !== null ? 'New subfolder' : 'New folder'}
          aria-label="Create folder"
        >
          <FolderPlus size={14} />
        </button>
      )}
    </div>
  );
}
