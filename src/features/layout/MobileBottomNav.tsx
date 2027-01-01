import { FileText, LayoutDashboard, Plus } from 'lucide-react';
import type { MobileView } from '../../types/navigation';

interface MobileBottomNavProps {
  mobileView: MobileView;
  onOpenNotesList: () => void;
  onOpenBoard: () => void;
  onOpenQuickCapture: () => void;
}

/**
 * Mobile bottom tactical action bar displayed when no note editor is open.
 */
export function MobileBottomNav({
  mobileView,
  onOpenNotesList,
  onOpenBoard,
  onOpenQuickCapture,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex shrink-0 items-center justify-around border-t border-border-subtle bg-bg-sidebar px-2 py-1.5 md:hidden"
    >
      <button
        onClick={onOpenNotesList}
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
        onClick={onOpenBoard}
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
        onClick={onOpenQuickCapture}
        className="flex h-11 min-w-[76px] flex-col items-center justify-center gap-0.5 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-3 text-[10px] font-medium tracking-[0.06em] text-accent-blue uppercase transition hover:bg-accent-blue/20"
      >
        <Plus size={16} />
        <span>New</span>
      </button>
    </nav>
  );
}
