import {
  ChevronRight,
  CornerLeftUp,
  FileText,
  Folder as FolderIcon,
  Pin,
  Star,
} from 'lucide-react';
import type { Folder, Note } from '../../types/models';
import type { ViewLocation } from '../../types/navigation';
import { getFolderPathString } from '../../utils/folders';

interface DirectoryListProps {
  location: ViewLocation;
  isSearching: boolean;
  parentFolderId: number | null;
  childFolders: Folder[];
  folderItemCounts: Map<number, number>;
  notes: Note[];
  allFolders: Folder[];
  activeNoteId: number | null;
  showPathHint: boolean;
  onSelectLocation: (location: ViewLocation) => void;
  onSelectNote: (id: number) => void;
}

/**
 * Scrollable listing inside the sidebar showing the optional parent (`..`) row,
 * direct child folders, matching notes, and contextual empty states.
 */
export function DirectoryList({
  location,
  isSearching,
  parentFolderId,
  childFolders,
  folderItemCounts,
  notes,
  allFolders,
  activeNoteId,
  showPathHint,
  onSelectLocation,
  onSelectNote,
}: DirectoryListProps) {
  return (
    <div className="flex-1 overflow-y-auto px-2 py-2">
      {/* Parent jump row (..) */}
      {!isSearching && location.kind === 'folder' && location.folderId !== null && (
        <button
          onClick={() => onSelectLocation({ kind: 'folder', folderId: parentFolderId })}
          className="mb-0.5 flex w-full cursor-pointer items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left font-mono text-xs text-text-muted transition hover:bg-bg-elevated/70 hover:text-text-primary"
        >
          <CornerLeftUp size={13} className="shrink-0" />
          <span>..</span>
        </button>
      )}

      {/* Direct child folders */}
      {childFolders.map((f) => {
        const count = f.id != null ? folderItemCounts.get(f.id) ?? 0 : 0;
        return (
          <button
            key={f.id}
            onClick={() =>
              f.id != null && onSelectLocation({ kind: 'folder', folderId: f.id })
            }
            className="group mb-0.5 flex w-full cursor-pointer items-center gap-2 rounded-[6px] border border-transparent px-2.5 py-1.5 text-left transition hover:border-border-subtle hover:bg-bg-elevated/70"
          >
            <FolderIcon
              size={14}
              className="shrink-0 text-accent-blue/85 transition group-hover:text-accent-blue"
            />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-text-primary">
              {f.name}
            </span>
            <span className="telemetry-value text-[10px] text-text-muted">{count}</span>
            <ChevronRight
              size={13}
              className="shrink-0 text-text-muted/60 transition group-hover:translate-x-0.5 group-hover:text-text-secondary"
            />
          </button>
        );
      })}

      {childFolders.length > 0 && notes.length > 0 && (
        <div className="mx-2 my-1.5 h-px bg-border-subtle" />
      )}

      {/* Notes */}
      {notes.map((n) => {
        const pathLabel = showPathHint
          ? getFolderPathString(n.folderId ?? null, allFolders)
          : '';
        return (
          <button
            key={n.id}
            onClick={() => n.id != null && onSelectNote(n.id)}
            className={`mb-1 w-full cursor-pointer rounded-[8px] px-2.5 py-2 text-left transition ${
              activeNoteId === n.id
                ? 'border border-accent-blue-border bg-bg-elevated'
                : 'border border-transparent hover:bg-bg-elevated/60'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <FileText size={13} className="shrink-0 text-text-muted" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-text-primary">
                {n.title || 'Untitled'}
              </span>
              {n.isPinned && <Pin size={11} className="shrink-0 text-accent-blue" />}
              {n.isFavorite && <Star size={11} className="shrink-0 text-status-caution" />}
            </div>
            <div className="mt-0.5 flex items-center gap-2 pl-[19px]">
              <span className="min-w-0 flex-1 truncate text-[11px] text-text-muted">
                {n.content.slice(0, 60) || 'Empty...'}
              </span>
              {showPathHint && (
                <span className="shrink-0 rounded bg-bg-base/80 px-1.5 py-0.5 font-mono text-[9px] text-text-muted">
                  /{pathLabel}
                </span>
              )}
            </div>
          </button>
        );
      })}

      {childFolders.length === 0 && notes.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center">
          <p className="text-xs font-medium text-text-secondary">
            {isSearching
              ? 'No matching notes'
              : location.kind === 'folder'
                ? 'This folder is empty'
                : `No ${location.kind} notes`}
          </p>
          <p className="text-[11px] text-text-muted">
            {isSearching
              ? 'Try a different keyword or tag.'
              : location.kind === 'folder'
                ? 'Create a subfolder or note here.'
                : 'Notes flagged here appear across all folders.'}
          </p>
        </div>
      )}
    </div>
  );
}
