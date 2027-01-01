import { Inbox, Pin, Star } from 'lucide-react';
import type { ViewLocation } from '../../types/navigation';

interface QuickAccessStripProps {
  location: ViewLocation;
  isSearching: boolean;
  counts: { inbox: number; pinned: number; favorites: number };
  onNavigate: (location: ViewLocation) => void;
}

/**
 * Compact 3-button bookmark strip for virtual cross-folder views
 * (Inbox, Pinned, and Favorites) displaying icon + live count.
 */
export function QuickAccessStrip({
  location,
  isSearching,
  counts,
  onNavigate,
}: QuickAccessStripProps) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      <button
        onClick={() => onNavigate({ kind: 'inbox' })}
        title={`Inbox (${counts.inbox})`}
        aria-label={`Inbox, ${counts.inbox} notes`}
        className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
          !isSearching && location.kind === 'inbox'
            ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
            : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
        }`}
      >
        <Inbox size={14} className="shrink-0" />
        <span className="telemetry-value text-xs font-medium">{counts.inbox}</span>
      </button>

      <button
        onClick={() => onNavigate({ kind: 'pinned' })}
        title={`Pinned (${counts.pinned})`}
        aria-label={`Pinned, ${counts.pinned} notes`}
        className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
          !isSearching && location.kind === 'pinned'
            ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
            : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
        }`}
      >
        <Pin size={14} className="shrink-0" />
        <span className="telemetry-value text-xs font-medium">{counts.pinned}</span>
      </button>

      <button
        onClick={() => onNavigate({ kind: 'favorites' })}
        title={`Favorites (${counts.favorites})`}
        aria-label={`Favorites, ${counts.favorites} notes`}
        className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 transition ${
          !isSearching && location.kind === 'favorites'
            ? 'border-status-caution/40 bg-status-caution/10 text-status-caution'
            : 'border-border-subtle bg-bg-base/50 text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
        }`}
      >
        <Star size={14} className="shrink-0" />
        <span className="telemetry-value text-xs font-medium">{counts.favorites}</span>
      </button>
    </div>
  );
}
