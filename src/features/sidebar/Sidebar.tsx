import { LayoutDashboard, Plus, Search } from 'lucide-react';
import type { Folder, Note } from '../../types/models';
import type { ViewLocation } from '../../types/navigation';
import { DirectoryList } from './DirectoryList';
import { FolderBreadcrumb } from './FolderBreadcrumb';
import { QuickAccessStrip } from './QuickAccessStrip';
import { SidebarFooter } from './SidebarFooter';

interface SidebarProps {
  visibleOnMobile: boolean;
  isBoardActive: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  location: ViewLocation;
  isSearching: boolean;
  counts: { inbox: number; pinned: number; favorites: number };
  breadcrumbs: Folder[];
  currentFolderId: number | null;
  parentFolderId: number | null;
  childFolders: Folder[];
  folderItemCounts: Map<number, number>;
  visibleNotes: Note[];
  allFolders: Folder[];
  activeNoteId: number | null;
  showPathHint: boolean;
  canInstall: boolean;
  onOpenBoard: () => void;
  onCreateNote: () => void;
  onNavigate: (location: ViewLocation) => void;
  onSelectLocation: (location: ViewLocation) => void;
  onAddFolder: () => void;
  onSelectNote: (id: number) => void;
  onInstall: () => void;
}

/**
 * Primary navigation sidebar housing app branding, search, quick-access filters,
 * nested folder browser, and backup/install controls.
 */
export function Sidebar({
  visibleOnMobile,
  isBoardActive,
  query,
  onQueryChange,
  location,
  isSearching,
  counts,
  breadcrumbs,
  currentFolderId,
  parentFolderId,
  childFolders,
  folderItemCounts,
  visibleNotes,
  allFolders,
  activeNoteId,
  showPathHint,
  canInstall,
  onOpenBoard,
  onCreateNote,
  onNavigate,
  onSelectLocation,
  onAddFolder,
  onSelectNote,
  onInstall,
}: SidebarProps) {
  return (
    <aside
      className={`${
        visibleOnMobile ? 'flex' : 'hidden md:flex'
      } min-h-0 flex-1 flex-col border-r border-border-subtle bg-bg-sidebar md:w-72 md:flex-none lg:w-80`}
    >
      <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
        <button
          onClick={onOpenBoard}
          className="flex cursor-pointer items-center gap-2 text-left text-sm font-semibold tracking-[0.18em] text-text-primary uppercase transition hover:text-accent-blue"
          title="Open Idea Board"
        >
          <span className="h-2 w-2 rounded-full bg-accent-blue" />
          <span>Memoir</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenBoard}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border transition ${
              isBoardActive
                ? 'border-accent-red-border bg-accent-red-soft text-accent-red'
                : 'border-border-subtle text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
            title="Idea Board"
            aria-label="Open Idea Board"
          >
            <LayoutDashboard size={14} />
          </button>
          <button
            onClick={onCreateNote}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-2.5 text-xs font-medium text-accent-blue transition hover:bg-accent-blue/20"
          >
            <Plus size={14} /> Note
          </button>
        </div>
      </div>

      <div className="shrink-0 space-y-2.5 border-b border-border-subtle p-3">
        <div className="flex items-center gap-2 rounded-[6px] border border-border-subtle bg-bg-base px-2.5 py-1.5 focus-within:border-accent-blue-border">
          <Search size={14} className="shrink-0 text-text-muted" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search notes / tags..."
            className="w-full bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
          />
          {query && (
            <button
              onClick={() => onQueryChange('')}
              className="cursor-pointer font-mono text-[10px] text-text-muted hover:text-text-primary"
              title="Clear search"
            >
              ESC
            </button>
          )}
        </div>

        <QuickAccessStrip
          location={location}
          isSearching={isSearching}
          counts={counts}
          onNavigate={onNavigate}
        />
      </div>

      <FolderBreadcrumb
        location={location}
        isSearching={isSearching}
        breadcrumbs={breadcrumbs}
        resultCount={visibleNotes.length}
        currentFolderId={currentFolderId}
        onSelectLocation={onSelectLocation}
        onAddFolder={onAddFolder}
      />

      <DirectoryList
        location={location}
        isSearching={isSearching}
        parentFolderId={parentFolderId}
        childFolders={childFolders}
        folderItemCounts={folderItemCounts}
        notes={visibleNotes}
        allFolders={allFolders}
        activeNoteId={activeNoteId}
        showPathHint={showPathHint}
        onSelectLocation={onSelectLocation}
        onSelectNote={onSelectNote}
      />

      <SidebarFooter canInstall={canInstall} onInstall={onInstall} />
    </aside>
  );
}
