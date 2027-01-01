import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Folder, Note } from '../../types/models';
import { extractNoteConnections } from '../../utils/connections';
import { BoardCard } from './BoardCard';
import { BoardConnections } from './BoardConnections';
import {
  CARD_WIDTH,
  computeDefaultBoardLayout,
  loadBoardPositions,
  saveBoardPositions,
  type Position,
} from './boardLayout';
import { BoardToolbar } from './BoardToolbar';
import { useBoardDrag } from './useBoardDrag';

interface IdeaBoardProps {
  notes: Note[];
  scopedNotes?: Note[];
  folders?: Folder[];
  scopeLabel?: string;
  onSelectNote: (id: number) => void;
  onCreateNote: () => void;
}

/**
 * Spatial "red string" pinboard displaying notes as draggable cards connected
 * by `[[WikiLink]]`/Markdown references and shared `#tags`.
 */
export function IdeaBoard({
  notes: allNotes,
  scopedNotes,
  folders = [],
  scopeLabel = 'Current',
  onSelectNote,
  onCreateNote,
}: IdeaBoardProps) {
  const [savedPositions, setSavedPositions] = useState<Record<number, Position>>(loadBoardPositions);
  const [scope, setScope] = useState<'global' | 'current'>('global');
  const [showLinks, setShowLinks] = useState(true);
  const [showTags, setShowTags] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const notes = scope === 'global' || !scopedNotes ? allNotes : scopedNotes;

  // Merge persisted coordinates with deterministic defaults so new notes always have a spot.
  const positions = useMemo(() => {
    const defaults = computeDefaultBoardLayout(notes);
    return { ...defaults, ...savedPositions };
  }, [notes, savedPositions]);

  const connections = useMemo(() => extractNoteConnections(notes), [notes]);

  const visibleConnections = useMemo(
    () => connections.filter((c) => (c.kind === 'tag' ? showTags : showLinks)),
    [connections, showLinks, showTags]
  );

  const connectedToHovered = useMemo(() => {
    if (hoveredId == null) return new Set<number>();
    const set = new Set<number>([hoveredId]);
    for (const c of visibleConnections) {
      if (c.sourceId === hoveredId) set.add(c.targetId);
      if (c.targetId === hoveredId) set.add(c.sourceId);
    }
    return set;
  }, [hoveredId, visibleConnections]);

  const canvasBounds = useMemo(() => {
    let maxX = 920;
    let maxY = 580;
    for (const note of notes) {
      if (note.id == null) continue;
      const pos = positions[note.id];
      if (!pos) continue;
      maxX = Math.max(maxX, pos.x + CARD_WIDTH + 120);
      maxY = Math.max(maxY, pos.y + 200);
    }
    return { width: maxX, height: maxY };
  }, [notes, positions]);

  const { draggingId, handlePointerDown, handlePointerMove, handlePointerUp } = useBoardDrag({
    positions,
    zoom,
    onUpdatePosition: setSavedPositions,
    onClickCard: onSelectNote,
  });

  function handleAutoLayout() {
    const next = computeDefaultBoardLayout(notes);
    setSavedPositions(next);
    saveBoardPositions(next);
    setZoom(1);
  }

  const directLinkCount = connections.filter((c) => c.kind !== 'tag').length;
  const tagLinkCount = connections.filter((c) => c.kind === 'tag').length;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-bg-base">
      <BoardToolbar
        noteCount={notes.length}
        directLinkCount={directLinkCount}
        tagLinkCount={tagLinkCount}
        hasScopedNotes={Boolean(scopedNotes)}
        scope={scope}
        scopeLabel={scopeLabel}
        showLinks={showLinks}
        showTags={showTags}
        zoom={zoom}
        onScopeChange={setScope}
        onToggleLinks={() => setShowLinks((v) => !v)}
        onToggleTags={() => setShowTags((v) => !v)}
        onAutoLayout={handleAutoLayout}
        onZoomChange={setZoom}
      />

      {/* Scrollable Dot-Grid Canvas */}
      <div className="board-canvas relative flex-1 overflow-auto overscroll-none">
        {notes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="h-3 w-3 rounded-full bg-accent-red/80 shadow-[0_0_12px_rgba(224,82,82,0.5)]" />
            <p className="text-sm font-medium text-text-primary">Your Idea Board is empty</p>
            <p className="max-w-sm text-xs leading-relaxed text-text-muted">
              Create notes and link them with{' '}
              <code className="rounded bg-bg-elevated px-1 py-0.5 text-text-primary">
                [[Note Title]]
              </code>{' '}
              or shared tags to see red strings connect your ideas.
            </p>
            <button
              onClick={onCreateNote}
              className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-md bg-accent-blue/20 px-3 py-1.5 text-xs font-medium text-accent-blue hover:bg-accent-blue/30"
            >
              <Plus size={14} /> Create First Note
            </button>
          </div>
        ) : (
          <div
            className="relative origin-top-left"
            style={{
              width: canvasBounds.width,
              height: canvasBounds.height,
              transform: `scale(${zoom})`,
            }}
          >
            <BoardConnections
              width={canvasBounds.width}
              height={canvasBounds.height}
              connections={visibleConnections}
              positions={positions}
              hoveredId={hoveredId}
            />

            {notes.map((note) => {
              if (note.id == null) return null;
              const pos = positions[note.id];
              if (!pos) return null;

              return (
                <BoardCard
                  key={note.id}
                  note={note}
                  position={pos}
                  folders={folders}
                  showFolderPath={scope === 'global' && folders.length > 0}
                  isDragging={draggingId === note.id}
                  isHighlighted={hoveredId === note.id}
                  isDimmed={hoveredId != null && !connectedToHovered.has(note.id)}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onHoverStart={setHoveredId}
                  onHoverEnd={(id) => setHoveredId((current) => (current === id ? null : current))}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Subtle Bottom Hint */}
      <div className="flex items-center justify-between border-t border-border-subtle bg-bg-sidebar/80 px-4 py-1.5 text-[11px] text-text-muted">
        <span>
          Drag cards to organize · Click a card to open · Use{' '}
          <code className="rounded bg-bg-elevated px-1 text-text-primary">[[Note Title]]</code> or
          shared <code className="rounded bg-bg-elevated px-1 text-text-primary">#tags</code> to
          connect
        </span>
      </div>
    </section>
  );
}
