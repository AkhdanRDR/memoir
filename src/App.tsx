import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FolderPlus, Plus, Search, Upload } from 'lucide-react';
import { db } from './db/memoirDb';
import { NoteEditor } from './components/NoteEditor';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { exportToJSON, importFromJSON } from './utils/backup';

export default function App() {
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pinned' | 'favorite'>('all');
  const [selectedFolder, setSelectedFolder] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.folders.toArray(), []) ?? [];

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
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

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-bg-base text-text-primary">
      <aside
      className={`${
          activeNote ? 'hidden md:flex' : 'flex'
        } w-full flex-col border-r border-border-subtle bg-bg-sidebar md:w-72 lg:w-80`}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
          <h1 className="text-sm font-semibold tracking-[0.18em] text-text-primary uppercase">
            Memoir
          </h1>
          <button
            onClick={handleQuickNote}
            className="flex items-center gap-1 rounded-md bg-accent-blue/15 px-2.5 py-1 text-xs font-medium text-accent-blue hover:bg-accent-blue/25"
          >
            <Plus size={14} /> Note
          </button>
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

          <div className="mt-2.5 flex gap-1.5 text-xs">
            {(['all', 'pinned', 'favorite'] as const).map((mode) => (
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
              onClick={() => setActiveNoteId(n.id ?? null)}
              className={`mb-1 w-full rounded-md px-3 py-2 text-left transition ${
                activeNoteId === n.id
                  ? 'border border-accent-blue/40 bg-bg-elevated'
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

        <div className="flex items-center justify-between border-t border-border-subtle px-3 py-2.5 text-xs text-text-muted">
          <button onClick={exportToJSON} className="flex items-center gap-1 hover:text-text-primary">
            <Download size={14} /> Export
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 hover:text-text-primary"
          >
            <Upload size={14} /> Import
          </button>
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

      <div className={`${activeNote ? 'flex' : 'hidden md:flex'} flex-1 overflow-hidden`}>
      <NoteEditor
        note={activeNote}
        onDelete={handleDeleteNote}
        onBack={() => setActiveNoteId(null)}
      />
    </div>

      <QuickCaptureModal />
    </div>
  );
}