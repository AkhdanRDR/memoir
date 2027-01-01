import {
  Folder as FolderIcon,
  Globe,
  Hash,
  LayoutGrid,
  Link2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';

interface BoardToolbarProps {
  noteCount: number;
  directLinkCount: number;
  tagLinkCount: number;
  hasScopedNotes: boolean;
  scope: 'global' | 'current';
  scopeLabel: string;
  showLinks: boolean;
  showTags: boolean;
  zoom: number;
  onScopeChange: (scope: 'global' | 'current') => void;
  onToggleLinks: () => void;
  onToggleTags: () => void;
  onAutoLayout: () => void;
  onZoomChange: (nextZoom: number) => void;
}

/**
 * Tactical header toolbar for the Idea Board containing live counts, scope toggle,
 * edge visibility filters, auto-arrange, and zoom controls.
 */
export function BoardToolbar({
  noteCount,
  directLinkCount,
  tagLinkCount,
  hasScopedNotes,
  scope,
  scopeLabel,
  showLinks,
  showTags,
  zoom,
  onScopeChange,
  onToggleLinks,
  onToggleTags,
  onAutoLayout,
  onZoomChange,
}: BoardToolbarProps) {
  return (
    <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-sidebar/95 px-3 py-2 backdrop-blur-xs md:px-4 md:py-2.5">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-accent-red shadow-[0_0_8px_rgba(217,83,79,0.6)]" />
          <h2 className="hud-label text-text-primary">
            IDEA.BOARD
          </h2>
        </div>
        <span className="telemetry-value hidden text-[11px] text-text-muted sm:inline">
          {noteCount}N · {directLinkCount}L · {tagLinkCount}T
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {hasScopedNotes && (
          <div
            className="flex h-7 items-center overflow-hidden rounded-[6px] border border-border-default bg-bg-canvas"
            role="group"
            aria-label="Board scope"
          >
            <button
              onClick={() => onScopeChange('global')}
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
              onClick={() => onScopeChange('current')}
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
          onClick={onToggleLinks}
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
          onClick={onToggleTags}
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
          onClick={onAutoLayout}
          className="flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-border-default px-2 text-[11px] text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
          title="Auto-arrange cards"
        >
          <LayoutGrid size={12} /> Arrange
        </button>

        <div className="flex h-7 items-center overflow-hidden rounded-[6px] border border-border-default bg-bg-canvas">
          <button
            onClick={() => onZoomChange(Math.max(0.55, Number((zoom - 0.1).toFixed(2))))}
            className="flex h-full cursor-pointer items-center px-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            title="Zoom out"
          >
            <Minus size={12} />
          </button>
          <button
            onClick={() => onZoomChange(1)}
            className="telemetry-value flex h-full cursor-pointer items-center px-1.5 text-[11px] text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => onZoomChange(Math.min(1.5, Number((zoom + 0.1).toFixed(2))))}
            className="flex h-full cursor-pointer items-center px-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            title="Zoom in"
          >
            <Plus size={12} />
          </button>
        </div>

        <button
          onClick={() => onZoomChange(1)}
          className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-border-default text-text-secondary hover:bg-bg-elevated hover:text-text-primary sm:inline-flex"
          title="Reset view"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}
