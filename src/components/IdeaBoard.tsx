import { useMemo, useRef, useState } from 'react';
import {
  Folder as FolderIcon,
  Globe,
  Hash,
  LayoutGrid,
  Link2,
  Minus,
  Pin,
  Plus,
  RotateCcw,
  Star,
} from 'lucide-react';
import type { Folder, Note } from '../db/memoirDb';
import { extractNoteConnections } from '../utils/connections';
import { getFolderPathString } from '../utils/folders';

interface Position {
  x: number;
  y: number;
}

interface IdeaBoardProps {
  notes: Note[];
  scopedNotes?: Note[];
  folders?: Folder[];
  scopeLabel?: string;
  onSelectNote: (id: number) => void;
  onCreateNote: () => void;
}

const STORAGE_KEY = 'memoir-board-positions-v1';
const CARD_WIDTH = 200;
const PIN_OFFSET_Y = 10;

function loadPositions(): Record<number, Position> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<number, Position>;
  } catch {
    return {};
  }
}

function savePositions(positions: Record<number, Position>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // ignore storage quota errors
  }
}

function computeDefaultLayout(notes: Note[]): Record<number, Position> {
  const layout: Record<number, Position> = {};
  const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(notes.length))));
  const gapX = 260;
  const gapY = 175;
  const padX = 72;
  const padY = 96;

  notes.forEach((note, index) => {
    if (note.id == null) return;
    const col = index % cols;
    const row = Math.floor(index / cols);
    // Slight deterministic stagger so the red-string board feels organic
    const jitterX = ((index * 37) % 24) - 12;
    const jitterY = ((index * 23) % 20) - 10;
    layout[note.id] = {
      x: padX + col * gapX + jitterX,
      y: padY + row * gapY + jitterY,
    };
  });

  return layout;
}

export function IdeaBoard({
  notes: allNotes,
  scopedNotes,
  folders = [],
  scopeLabel = 'Current',
  onSelectNote,
  onCreateNote,
}: IdeaBoardProps) {
  const [savedPositions, setSavedPositions] = useState<Record<number, Position>>(() => loadPositions());
  const [scope, setScope] = useState<'global' | 'current'>('global');
  const [showLinks, setShowLinks] = useState(true);
  const [showTags, setShowTags] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);

  const notes = scope === 'global' || !scopedNotes ? allNotes : scopedNotes;

  const dragRef = useRef<{
    id: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Merge saved positions with deterministic defaults so new notes always have coordinates
  const positions = useMemo(() => {
    const defaults = computeDefaultLayout(notes);
    return { ...defaults, ...savedPositions };
  }, [notes, savedPositions]);

  const connections = useMemo(() => extractNoteConnections(notes), [notes]);

  const visibleConnections = useMemo(() => {
    return connections.filter((c) => {
      if (c.kind === 'tag') return showTags;
      return showLinks;
    });
  }, [connections, showLinks, showTags]);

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

  function handlePointerDown(e: React.PointerEvent, noteId: number) {
    if (e.button !== 0) return;
    const pos = positions[noteId] ?? { x: 80, y: 80 };
    dragRef.current = {
      id: noteId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    setDraggingId(noteId);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startClientX) / zoom;
    const dy = (e.clientY - drag.startClientY) / zoom;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
    }
    const nextX = Math.max(16, drag.originX + dx);
    const nextY = Math.max(64, drag.originY + dy);
    setSavedPositions((prev) => ({
      ...prev,
      [drag.id]: { x: nextX, y: nextY },
    }));
  }

  function handlePointerUp(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    const wasMoved = drag.moved;
    const noteId = drag.id;
    dragRef.current = null;
    setDraggingId(null);

    if (wasMoved) {
      setSavedPositions((prev) => {
        const next = { ...positions, ...prev };
        savePositions(next);
        return next;
      });
    } else {
      onSelectNote(noteId);
    }
  }

  function handleAutoLayout() {
    const next = computeDefaultLayout(notes);
    setSavedPositions(next);
    savePositions(next);
    setZoom(1);
  }

  const directLinkCount = connections.filter((c) => c.kind !== 'tag').length;
  const tagLinkCount = connections.filter((c) => c.kind === 'tag').length;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-bg-base">
      {/* Tactical Board Header (DESIGN.md) */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-sidebar/95 px-3 py-2 backdrop-blur-xs md:px-4 md:py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-accent-red shadow-[0_0_8px_rgba(217,83,79,0.6)]" />
            <h2 className="hud-label text-text-primary">
              IDEA.BOARD
            </h2>
          </div>
          <span className="telemetry-value hidden text-[11px] text-text-muted sm:inline">
            {notes.length}N · {directLinkCount}L · {tagLinkCount}T
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {scopedNotes && (
            <div
              className="flex h-7 items-center overflow-hidden rounded-[6px] border border-border-default bg-bg-canvas"
              role="group"
              aria-label="Board scope"
            >
              <button
                onClick={() => setScope('global')}
                className={`flex h-full cursor-pointer items-center gap-1 px-2 text-[11px] font-medium transition ${
                  scope === 'global'
                    ? 'bg-accent-blue-soft text-accent-blue'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                }`}
                title="Show all notes across folders"
              >
                <Globe size={11} /> Global
              </button>
              <button
                onClick={() => setScope('current')}
                className={`flex h-full max-w-[120px] cursor-pointer items-center gap-1 truncate border-l border-border-subtle px-2 text-[11px] font-medium transition ${
                  scope === 'current'
                    ? 'bg-accent-blue-soft text-accent-blue'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                }`}
                title={`Show only ${scopeLabel}`}
              >
                <FolderIcon size={11} className="shrink-0" />
                <span className="truncate">{scopeLabel}</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setShowLinks((v) => !v)}
            className={`flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border px-2 text-[11px] font-medium transition ${
              showLinks
                ? 'border-accent-red-border bg-accent-red-soft text-accent-red'
                : 'border-border-default text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
            title="Toggle [[WikiLink]] & Markdown link red strings"
          >
            <Link2 size={12} /> Links
          </button>

          <button
            onClick={() => setShowTags((v) => !v)}
            className={`flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border px-2 text-[11px] font-medium transition ${
              showTags
                ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                : 'border-border-default text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
            title="Toggle shared #tag dashed connections"
          >
            <Hash size={12} /> Tags
          </button>

          <div className="mx-0.5 hidden h-4 w-px bg-border-subtle sm:block" />

          <button
            onClick={handleAutoLayout}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-border-default px-2 text-[11px] text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
            title="Auto-arrange cards"
          >
            <LayoutGrid size={12} /> Arrange
          </button>

          <div className="flex h-7 items-center overflow-hidden rounded-[6px] border border-border-default bg-bg-canvas">
            <button
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
              className="flex h-full cursor-pointer items-center px-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              title="Zoom out"
            >
              <Minus size={12} />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="telemetry-value flex h-full cursor-pointer items-center px-1.5 text-[11px] text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              title="Reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              className="flex h-full cursor-pointer items-center px-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              title="Zoom in"
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            onClick={() => setZoom(1)}
            className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-border-default text-text-secondary hover:bg-bg-elevated hover:text-text-primary sm:inline-flex"
            title="Reset view"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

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
            {/* Red String SVG Layer */}
            <svg
              width={canvasBounds.width}
              height={canvasBounds.height}
              className="pointer-events-none absolute inset-0"
            >
              {visibleConnections.map((conn) => {
                const a = positions[conn.sourceId];
                const b = positions[conn.targetId];
                if (!a || !b) return null;

                const x1 = a.x + CARD_WIDTH / 2;
                const y1 = a.y + PIN_OFFSET_Y;
                const x2 = b.x + CARD_WIDTH / 2;
                const y2 = b.y + PIN_OFFSET_Y;

                const dx = x2 - x1;
                const dy = y2 - y1;
                const dist = Math.hypot(dx, dy);
                // Natural pinboard string sag
                const sag = Math.min(55, dist * 0.14);
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2 + sag;

                const isHighlighted =
                  hoveredId != null &&
                  (conn.sourceId === hoveredId || conn.targetId === hoveredId);
                const isDimmed = hoveredId != null && !isHighlighted;
                const isTag = conn.kind === 'tag';

                return (
                  <g key={conn.id}>
                    <path
                      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                      fill="none"
                      stroke={isTag ? '#58A6FF' : '#D9534F'}
                      strokeWidth={isHighlighted ? (isTag ? 2 : 2.6) : isTag ? 1.25 : 1.85}
                      strokeDasharray={isTag ? '5 5' : undefined}
                      strokeOpacity={isDimmed ? 0.12 : isHighlighted ? 0.95 : isTag ? 0.45 : 0.78}
                      strokeLinecap="round"
                      className="transition-[stroke-opacity,stroke-width] duration-150"
                    />
                    {isHighlighted && (
                      <text
                        x={mx}
                        y={my - 4}
                        textAnchor="middle"
                        className="fill-text-primary font-mono text-[10px] font-medium"
                        style={{ paintOrder: 'stroke', stroke: '#1D1D1B', strokeWidth: 4 }}
                      >
                        {conn.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Draggable Note Cards */}
            {notes.map((note) => {
              if (note.id == null) return null;
              const pos = positions[note.id];
              if (!pos) return null;

              const isDragging = draggingId === note.id;
              const isDimmed = hoveredId != null && !connectedToHovered.has(note.id);
              const isHighlighted = hoveredId === note.id;

              return (
                <div
                  key={note.id}
                  onPointerDown={(e) => handlePointerDown(e, note.id!)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onMouseEnter={() => setHoveredId(note.id!)}
                  onMouseLeave={() => setHoveredId((id) => (id === note.id ? null : id))}
                  style={{
                    transform: `translate(${pos.x}px, ${pos.y}px)`,
                    width: CARD_WIDTH,
                    zIndex: isDragging ? 30 : isHighlighted ? 20 : 10,
                  }}
                  className={`group absolute touch-none select-none rounded-[8px] border bg-bg-elevated/95 p-3 pt-4 shadow-lg backdrop-blur-xs transition-[opacity,border-color,box-shadow] duration-150 ${
                    isDragging
                      ? 'cursor-grabbing border-accent-red-border shadow-2xl'
                      : isHighlighted
                        ? 'cursor-grab border-accent-red-border shadow-xl'
                        : 'cursor-grab border-border-default hover:border-border-strong'
                  } ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                >
                  {/* Push-pin head */}
                  <span
                    className={`absolute top-[4px] left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border border-black/30 transition-transform ${
                      note.isPinned
                        ? 'bg-accent-blue shadow-[0_0_8px_rgba(77,163,255,0.7)]'
                        : 'bg-accent-red shadow-[0_0_7px_rgba(224,82,82,0.65)]'
                    } ${isHighlighted ? 'scale-125' : ''}`}
                  />

                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-text-primary">
                      {note.title || 'Untitled'}
                    </h3>
                    <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                      {note.isPinned && <Pin size={10} className="text-accent-blue" />}
                      {note.isFavorite && <Star size={10} className="text-amber-400" />}
                    </div>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-text-muted">
                    {note.content.replace(/[#*_`>[\]]/g, '').trim() || 'Empty note...'}
                  </p>

                  {scope === 'global' && folders.length > 0 && (
                    <div className="mt-2 flex items-center gap-1 text-[9px] text-text-muted">
                      <FolderIcon size={9} className="shrink-0 text-text-muted/80" />
                      <span className="truncate font-mono">
                        /{getFolderPathString(note.folderId ?? null, folders)}
                      </span>
                    </div>
                  )}

                  {note.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-bg-sidebar px-1.5 py-0.5 text-[10px] text-accent-blue/90"
                        >
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="text-[10px] text-text-muted">
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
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
