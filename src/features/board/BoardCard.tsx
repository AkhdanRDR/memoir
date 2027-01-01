import { Folder as FolderIcon, Pin, Star } from 'lucide-react';
import type { Folder, Note } from '../../types/models';
import { getFolderPathString } from '../../utils/folders';
import { CARD_WIDTH, type Position } from './boardLayout';

interface BoardCardProps {
  note: Note;
  position: Position;
  folders: Folder[];
  showFolderPath: boolean;
  isDragging: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  onPointerDown: (e: React.PointerEvent, noteId: number) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onHoverStart: (noteId: number) => void;
  onHoverEnd: (noteId: number) => void;
}

/**
 * Individual draggable note card rendered on the Idea Board dot-grid canvas
 * with a top push-pin indicator, preview snippet, optional folder path, and tags.
 */
export function BoardCard({
  note,
  position,
  folders,
  showFolderPath,
  isDragging,
  isHighlighted,
  isDimmed,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onHoverStart,
  onHoverEnd,
}: BoardCardProps) {
  if (note.id == null) return null;
  const noteId = note.id;

  return (
    <div
      onPointerDown={(e) => onPointerDown(e, noteId)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onMouseEnter={() => onHoverStart(noteId)}
      onMouseLeave={() => onHoverEnd(noteId)}
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`,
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

      {showFolderPath && (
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
            <span className="text-[10px] text-text-muted">+{note.tags.length - 3}</span>
          )}
        </div>
      )}
    </div>
  );
}
