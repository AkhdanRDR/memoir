import { useRef, useState } from 'react';
import type { Position } from './boardLayout';
import { saveBoardPositions } from './boardLayout';

interface UseBoardDragOptions {
  positions: Record<number, Position>;
  zoom: number;
  onUpdatePosition: (updater: (prev: Record<number, Position>) => Record<number, Position>) => void;
  onClickCard: (noteId: number) => void;
}

const DRAG_THRESHOLD_PX = 4;

/**
 * Handles pointer-captured dragging of Idea Board cards with zoom-compensated deltas.
 * Distinguishes short clicks (opening the note) from drags (persisting the new coordinates).
 */
export function useBoardDrag({
  positions,
  zoom,
  onUpdatePosition,
  onClickCard,
}: UseBoardDragOptions) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const dragRef = useRef<{
    id: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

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
    if (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX) {
      drag.moved = true;
    }
    const nextX = Math.max(16, drag.originX + dx);
    const nextY = Math.max(64, drag.originY + dy);
    onUpdatePosition((prev) => ({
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
      onUpdatePosition((prev) => {
        const next = { ...positions, ...prev };
        saveBoardPositions(next);
        return next;
      });
    } else {
      onClickCard(noteId);
    }
  }

  return {
    draggingId,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
