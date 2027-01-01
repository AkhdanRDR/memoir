import type { Note } from '../../types/models';

export interface Position {
  x: number;
  y: number;
}

export const BOARD_STORAGE_KEY = 'memoir-board-positions-v1';
export const CARD_WIDTH = 200;
export const PIN_OFFSET_Y = 10;

/** Reads persisted card coordinates from `localStorage`, returning `{}` on failure. */
export function loadBoardPositions(): Record<number, Position> {
  try {
    const raw = localStorage.getItem(BOARD_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<number, Position>;
  } catch {
    return {};
  }
}

/** Saves card coordinates to `localStorage`, ignoring storage quota errors. */
export function saveBoardPositions(positions: Record<number, Position>): void {
  try {
    localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Computes a deterministic staggered grid layout for the given notes so new cards
 * always receive valid coordinates and the board keeps an organic pinboard feel.
 */
export function computeDefaultBoardLayout(notes: Note[]): Record<number, Position> {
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
    const jitterX = ((index * 37) % 24) - 12;
    const jitterY = ((index * 23) % 20) - 10;
    layout[note.id] = {
      x: padX + col * gapX + jitterX,
      y: padY + row * gapY + jitterY,
    };
  });

  return layout;
}
