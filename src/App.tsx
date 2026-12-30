import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileText, FolderPlus, LayoutDashboard, MonitorDown, Plus, Search, Upload } from 'lucide-react';
import { db } from './db/memoirDb';
import { IdeaBoard } from './components/IdeaBoard';
import { NoteEditor } from './components/NoteEditor';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { exportToJSON, importFromJSON } from './utils/backup';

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
  const [filterMode, setFilterMode] = useState<'all' | 'inbox' | 'pinned' | 'favorite'>('all');
  const [selectedFolder, setSelectedFolder] = useState<number | null>(null);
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

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (filterMode === 'inbox' && !n.isInbox) return false;
        if (filterMode === 'pinned' && !n.isPinned) return false;
        if (filterMode === 'favorite' && !n.isFavorite) return false;
        if (selectedFolder !== null && n.folderId !== selectedFolder) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.includes(q))
        );
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt);
  }, [notes, query, filterMode, selectedFolder]);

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
      folderId: selectedFolder,
      tags: [],
      isFavorite: false,
      isPinned: false,
      isInbox: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setActiveNoteId(id);
  }

  async function handleAddFolder() {
    const name = prompt('Nama folder baru:');
    if (!name?.trim()) return;
    await db.folders.add({ name: name.trim(), createdAt: Date.now() }).catch(() => {});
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

        <div className="p-3">
          <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-bg-base px-2.5 py-1.5">
            <Search size={14} className="text-text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari catatan / tag..."
              className="w-full bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
            {(['all', 'inbox', 'pinned', 'favorite'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setFilterMode(mode)}
                className={`rounded px-2 py-1 capitalize ${
                  filterMode === mode
                    ? 'bg-accent-blue/20 text-accent-blue'
                    : 'text-text-muted hover:bg-bg-elevated'
                }`}
              >
                {mode}
                {mode === 'inbox' && inboxCount > 0 ? ` (${inboxCount})` : ''}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-text-muted uppercase">
            <span>Folders</span>
            <button onClick={handleAddFolder} className="hover:text-accent-blue">
              <FolderPlus size={14} />
            </button>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <button
              onClick={() => setSelectedFolder(null)}
              className={`rounded px-2 py-0.5 text-xs ${
                selectedFolder === null ? 'bg-bg-elevated text-text-primary' : 'text-text-muted'
              }`}
            >
              All
            </button>
            {folders.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFolder(f.id ?? null)}
                className={`rounded px-2 py-0.5 text-xs ${
                  selectedFolder === f.id ? 'bg-bg-elevated text-accent-blue' : 'text-text-muted'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {filteredNotes.map((n) => (
            <button
              key={n.id}
              onClick={() => n.id != null && openNote(n.id)}
              className={`mb-1 w-full rounded-[8px] px-3 py-2 text-left transition ${
                activeNoteId === n.id
                  ? 'border border-accent-blue-border bg-bg-elevated'
                  : 'border border-transparent hover:bg-bg-elevated/60'
              }`}
            >
              <div className="truncate text-sm font-medium text-text-primary">
                {n.isPinned ? '• ' : ''}{n.title || 'Untitled'}
              </div>
              <div className="truncate text-xs text-text-muted">
                {n.content.slice(0, 60) || 'Kosong...'}
              </div>
            </button>
          ))}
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
            notes={filteredNotes}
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