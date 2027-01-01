import { useEffect, useState } from 'react';
import {
  createBlankNote,
  createFolderIfUnique,
  deleteNoteById,
} from './db/repositories';
import { IdeaBoard } from './features/board/IdeaBoard';
import { QuickCaptureModal } from './features/capture/QuickCaptureModal';
import { NoteEditor } from './features/editor/NoteEditor';
import { MobileBottomNav } from './features/layout/MobileBottomNav';
import { Sidebar } from './features/sidebar/Sidebar';
import { useFolderNavigation } from './hooks/useFolderNavigation';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { useMemoirData } from './hooks/useMemoirData';
import type { MobileView } from './types/navigation';
import { clearCaptureQueryParams, readInitialCaptureFromUrl } from './utils/parsing';

/**
 * Top-level application shell coordinating reactive data, directory navigation,
 * active note selection, and responsive layout across Sidebar, Editor, Board,
 * Mobile Bottom Nav, and Quick Capture modal.
 */
export default function App() {
  const [initialCapture] = useState(() => readInitialCaptureFromUrl());
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>('list');
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(initialCapture.open);

  const { canInstall, install } = useInstallPrompt();
  const { notes, folders, allTags, counts, folderItemCounts } = useMemoirData();
  const nav = useFolderNavigation(notes, folders);

  // Strip one-shot quick-capture / Web Share query params after initial hydration.
  useEffect(() => {
    clearCaptureQueryParams();
  }, []);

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
    const id = await createBlankNote({
      folderId: nav.currentFolderId,
      isFavorite: nav.location.kind === 'favorites',
      isPinned: nav.location.kind === 'pinned',
      isInbox: nav.location.kind === 'inbox',
    });
    setActiveNoteId(id);
  }

  async function handleAddFolder() {
    const name = prompt(
      nav.currentFolderId !== null ? 'New subfolder name:' : 'New folder name:'
    );
    if (!name) return;
    await createFolderIfUnique(name, nav.currentFolderId, folders);
  }

  async function handleDeleteNote(id: number) {
    await deleteNoteById(id);
    if (activeNoteId === id) setActiveNoteId(null);
  }

  const showSidebarOnMobile = !activeNote && mobileView === 'list';
  const showMainOnMobile = Boolean(activeNote) || mobileView === 'board';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-bg-canvas text-text-primary md:flex-row">
      <Sidebar
        visibleOnMobile={showSidebarOnMobile}
        isBoardActive={activeNote === null}
        query={nav.query}
        onQueryChange={nav.setQuery}
        location={nav.location}
        isSearching={nav.isSearching}
        counts={counts}
        breadcrumbs={nav.breadcrumbs}
        currentFolderId={nav.currentFolderId}
        parentFolderId={nav.parentFolderId}
        childFolders={nav.childFolders}
        folderItemCounts={folderItemCounts}
        visibleNotes={nav.visibleNotes}
        allFolders={folders}
        activeNoteId={activeNoteId}
        showPathHint={nav.showPathHint}
        canInstall={canInstall}
        onOpenBoard={openBoard}
        onCreateNote={handleQuickNote}
        onNavigate={nav.navigateTo}
        onSelectLocation={nav.setLocation}
        onAddFolder={handleAddFolder}
        onSelectNote={openNote}
        onInstall={install}
      />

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
            scopedNotes={nav.visibleNotes}
            folders={folders}
            scopeLabel={nav.boardScopeLabel}
            onSelectNote={openNote}
            onCreateNote={handleQuickNote}
          />
        )}
      </div>

      {!activeNote && (
        <MobileBottomNav
          mobileView={mobileView}
          onOpenNotesList={openNotesList}
          onOpenBoard={openBoard}
          onOpenQuickCapture={() => setQuickCaptureOpen(true)}
        />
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
