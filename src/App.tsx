import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/memoirDb';
import { IdeaBoard } from './components/IdeaBoard';
import { NoteEditor } from './components/NoteEditor';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { exportToJSON, importFromJSON } from './utils/backup';
import { getChildFolders, getFolderPath, getFolderPathString } from './utils/folders';
import {
  ChevronRight,
  CornerLeftUp,
  Download,
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  Inbox,
  LayoutDashboard,
  MonitorDown,
  Pin,
  Plus,
  Search,
  Star,
  Upload,
} from 'lucide-react';

type ViewLocation =
  | { kind: 'folder'; folderId: number | null }
  | { kind: 'inbox' }
  | { kind: 'pinned' }
  | { kind: 'favorites' };

function getInitialCaptureState(): { open: boolean; text: string } {
  const params = new URLSearchParams(window.location.search);
  const shareTitle = params.get('share_title')?.trim() ?? '';
  const shareText = params.get('share_text')?.trim() ?? '';
  const shareUrl = params.get('share_url')?.trim() ?? '';

  const sharedParts = [shareTitle, shareText, shareUrl].filter(
    (part, index, arr) => part.length > 0 && arr.indexOf(part) === index
  );
  const sharedText = sharedParts.join('\n');
  const shouldOpen = params.get('capture') === '1' || sharedText.length > 0;

  return { open: shouldOpen, text: sharedText };
}

export default function App() {
  const [initialCapture] = useState(getInitialCaptureState);
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'board'>('list');
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(initialCapture.open);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState<ViewLocation>({ kind: 'folder', folderId: null });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { canInstall, install } = useInstallPrompt();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const captureKeys = ['capture', 'share_title', 'share_text', 'share_url'];
    let changed = false;
    for (const key of captureKeys) {
      if (params.has(key)) {
        params.delete(key);
        changed = true;
      }
    }
    if (changed) {
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.folders.toArray(), []) ?? [];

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

  const inboxCount = useMemo(() => notes.filter((n) => n.isInbox).length, [notes]);
  const pinnedCount = useMemo(() => notes.filter((n) => n.isPinned).length, [notes]);
  const favoriteCount = useMemo(() => notes.filter((n) => n.isFavorite).length, [notes]);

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

  const folderItemCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const f of folders) {
      if (f.parentId != null) {
        counts.set(f.parentId, (counts.get(f.parentId) ?? 0) + 1);
      }
    }
    for (const n of notes) {
      if (n.folderId != null) {
        counts.set(n.folderId, (counts.get(n.folderId) ?? 0) + 1);
      }
    }
    return counts;
  }, [folders, notes]);

  const visibleNotes = useMemo(() => {
    const byPinnedThenRecent = (a: (typeof notes)[number], b: (typeof notes)[number]) =>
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

  const showPathHint = isSearching || location.kind !== 'folder';

  const boardScopeLabel = useMemo(() => {
    if (isSearching) return 'Search';
    if (location.kind === 'inbox') return 'Inbox';
    if (location.kind === 'pinned') return 'Pinned';
    if (location.kind === 'favorites') return 'Favorites';
    if (location.folderId === null) return 'Root';
    return breadcrumbs[breadcrumbs.length - 1]?.name ?? 'Folder';
  }, [isSearching, location, breadcrumbs]);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  function openBoard() {
    setActiveNoteId(null);
    setMobileView('board');
  }

  function openNotesList() {
    setActiveNoteId(null);
    setMobileView('list');
  }

  function openNote(id: number) {
    setActiveNoteId(id);
  }

  async function handleQuickNote() {
    const id = await db.notes.add({
      type: 'note',
      title: 'Quick Note',
      content: '',
      folderId: currentFolderId,
      tags: [],
      isFavorite: location.kind === 'favorites',
      isPinned: location.kind === 'pinned',
      isInbox: location.kind === 'inbox',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setActiveNoteId(id);
  }

  async function handleAddFolder() {
    const name = prompt(
      currentFolderId !== null
        ? 'New subfolder name:'
        : 'New folder name:'
    );
    const trimmed = name?.trim();
    if (!trimmed) return;

    const duplicate = folders.some(
      (f) =>
        (f.parentId ?? null) === currentFolderId &&
        f.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return;

    await db.folders
      .add({ name: trimmed, parentId: currentFolderId, createdAt: Date.now() })
      .catch(() => {});
  }

  async function handleDeleteNote(id: number) {
    await db.notes.delete(id);
    if (activeNoteId === id) setActiveNoteId(null);
  }

  const showSidebarOnMobile = !activeNote && mobileView === 'list';
  const showMainOnMobile = Boolean(activeNote) || mobileView === 'board';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-bg-canvas text-text-primary md:flex-row">
      <aside
        className={`${
          showSidebarOnMobile ? 'flex' : 'hidden md:flex'
        } min-h-0 flex-1 flex-col border-r border-border-subtle bg-bg-sidebar md:w-72 md:flex-none lg:w-80`}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
          <button
            onClick={openBoard}
            className="flex cursor-pointer items-center gap-2 text-left text-sm font-semibold tracking-[0.18em] text-text-primary uppercase transition hover:text-accent-blue"
            title="Open Idea Board"
          >
            <span className="h-2 w-2 rounded-full bg-accent-blue" />
            <span>Memoir</span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              onClick={openBoard}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border transition ${
                activeNote === null
                  ? 'border-accent-red-border bg-accent-red-soft text-accent-red'
                  : 'border-border-subtle text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
              }`}
              title="Idea Board"
              aria-label="Open Idea Board"
            >
              <LayoutDashboard size={14} />
            </button>
            <button
              onClick={handleQuickNote}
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes / tags..."
              className="w-full bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="cursor-pointer font-mono text-[10px] text-text-muted hover:text-text-primary"
                title="Clear search"
              >
                ESC
              </button>
            )}
          </div>

          {/* Option A: Compact Quick Access / Bookmarks strip (icon + count) */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => {
                setQuery('');
                setLocation({ kind: 'inbox' });
              }}
              title={`Inbox (${inboxCount})`}
              aria-label={`Inbox, ${inboxCount} notes`}
              className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
                !isSearching && location.kind === 'inbox'
                  ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                  : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <Inbox size={14} className="shrink-0" />
              <span className="telemetry-value text-xs font-medium">{inboxCount}</span>
            </button>

            <button
              onClick={() => {
                setQuery('');
                setLocation({ kind: 'pinned' });
              }}
              title={`Pinned (${pinnedCount})`}
              aria-label={`Pinned, ${pinnedCount} notes`}
              className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
                !isSearching && location.kind === 'pinned'
                  ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                  : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <Pin size={14} className="shrink-0" />
              <span className="telemetry-value text-xs font-medium">{pinnedCount}</span>
            </button>

            <button
              onClick={() => {
                setQuery('');
                setLocation({ kind: 'favorites' });
              }}
              title={`Favorites (${favoriteCount})`}
              aria-label={`Favorites, ${favoriteCount} notes`}
              className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
                !isSearching && location.kind === 'favorites'
                  ? 'border-status-caution/40 bg-status-caution/10 text-status-caution'
                  : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <Star size={14} className="shrink-0" />
              <span className="telemetry-value text-xs font-medium">{favoriteCount}</span>
            </button>
          </div>
        </div>

        {/* Focused Directory Breadcrumb / Virtual View Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-base/40 px-3 py-1.5">
          {isSearching ? (
            <div className="hud-label truncate text-accent-blue">
              SEARCH · {visibleNotes.length}
            </div>
          ) : location.kind === 'folder' ? (
            <nav
              aria-label="Folder path"
              className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto font-mono text-[11px]"
            >
              <button
                onClick={() => setLocation({ kind: 'folder', folderId: null })}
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
                        crumb.id != null && setLocation({ kind: 'folder', folderId: crumb.id })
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
                onClick={() => setLocation({ kind: 'folder', folderId: null })}
                className="cursor-pointer rounded px-1 py-0.5 font-mono text-[11px] text-text-muted transition hover:bg-bg-elevated hover:text-text-primary"
                title="Back to root folder"
              >
                /
              </button>
              <ChevronRight size={11} className="text-text-muted/70" />
              <span className="hud-label truncate text-text-primary">
                {location.kind} · {visibleNotes.length}
              </span>
            </div>
          )}

          {!isSearching && location.kind === 'folder' && (
            <button
              onClick={handleAddFolder}
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[5px] text-text-muted transition hover:bg-bg-elevated hover:text-accent-blue"
              title={currentFolderId !== null ? 'New subfolder' : 'New folder'}
              aria-label="Create folder"
            >
              <FolderPlus size={14} />
            </button>
          )}
        </div>

        {/* Focused Directory / Virtual View Listing */}
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {/* Parent jump row (..) */}
          {!isSearching && location.kind === 'folder' && location.folderId !== null && (
            <button
              onClick={() => setLocation({ kind: 'folder', folderId: parentFolderId })}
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
                onClick={() => f.id != null && setLocation({ kind: 'folder', folderId: f.id })}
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

          {childFolders.length > 0 && visibleNotes.length > 0 && (
            <div className="mx-2 my-1.5 h-px bg-border-subtle" />
          )}

          {/* Notes */}
          {visibleNotes.map((n) => {
            const pathLabel = showPathHint ? getFolderPathString(n.folderId ?? null, folders) : '';
            return (
              <button
                key={n.id}
                onClick={() => n.id != null && openNote(n.id)}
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

          {childFolders.length === 0 && visibleNotes.length === 0 && (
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

        <div className="flex items-center justify-between gap-2 border-t border-border-subtle px-3 py-2.5 text-xs text-text-muted">
          <div className="flex items-center gap-3">
            <button onClick={exportToJSON} className="flex items-center gap-1 hover:text-text-primary">
              <Download size={14} /> Export
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 hover:text-text-primary"
            >
              <Upload size={14} /> Import
            </button>
          </div>
          {canInstall && (
            <button
              onClick={install}
              className="flex cursor-pointer items-center gap-1 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-2 py-1 text-[11px] font-medium text-accent-blue transition hover:bg-accent-blue/20"
              title="Install Memoir App"
            >
              <MonitorDown size={13} /> Install
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importFromJSON(file);
              e.target.value = '';
            }}
          />
        </div>
      </aside>

      <div
        className={`${
          showMainOnMobile ? 'flex' : 'hidden md:flex'
        } min-h-0 flex-1 overflow-hidden`}
      >
        {activeNote ? (
          <NoteEditor
            note={activeNote}
            allNotes={notes}
            allTags={allTags}
            folders={folders}
            onDelete={handleDeleteNote}
            onBack={() => setActiveNoteId(null)}
            onSelectNote={openNote}
          />
        ) : (
          <IdeaBoard
            notes={notes}
            scopedNotes={visibleNotes}
            folders={folders}
            scopeLabel={boardScopeLabel}
            onSelectNote={openNote}
            onCreateNote={handleQuickNote}
          />
        )}
      </div>

      {/* Mobile Bottom Tactical Action Bar (DESIGN.md §4.3) */}
      {!activeNote && (
        <nav
          aria-label="Primary navigation"
          className="flex shrink-0 items-center justify-around border-t border-border-subtle bg-bg-sidebar px-2 py-1.5 md:hidden"
        >
          <button
            onClick={openNotesList}
            className={`flex h-11 min-w-[76px] flex-col items-center justify-center gap-0.5 rounded-[6px] px-3 text-[10px] font-medium tracking-[0.06em] uppercase transition ${
              mobileView === 'list'
                ? 'bg-accent-blue-soft text-accent-blue'
                : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
          >
            <FileText size={16} />
            <span>Notes</span>
          </button>

          <button
            onClick={openBoard}
            className={`flex h-11 min-w-[76px] flex-col items-center justify-center gap-0.5 rounded-[6px] px-3 text-[10px] font-medium tracking-[0.06em] uppercase transition ${
              mobileView === 'board'
                ? 'bg-accent-red-soft text-accent-red'
                : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
          >
            <LayoutDashboard size={16} />
            <span>Board</span>
          </button>

          <button
            onClick={() => setQuickCaptureOpen(true)}
            className="flex h-11 min-w-[76px] flex-col items-center justify-center gap-0.5 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-3 text-[10px] font-medium tracking-[0.06em] text-accent-blue uppercase transition hover:bg-accent-blue/20"
          >
            <Plus size={16} />
            <span>New</span>
          </button>
        </nav>
      )}

      <QuickCaptureModal
        open={quickCaptureOpen}
        onOpenChange={setQuickCaptureOpen}
        onOpenNote={openNote}
        initialText={initialCapture.text}
      />
    </div>
  );
}