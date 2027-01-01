interface TagSuggestionsPopoverProps {
  suggestions: string[];
  onPick: (tag: string) => void;
}

/**
 * Dropdown popover shown beneath the note tag metadata input for quick tag reuse.
 */
export function TagSuggestionsPopover({ suggestions, onPick }: TagSuggestionsPopoverProps) {
  return (
    <div className="stark-popover absolute left-0 top-full z-30 mt-2 w-full max-w-md rounded-[10px] border border-border-strong bg-bg-elevated p-2 shadow-2xl">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="hud-label">TAG.INDEX</span>
        <span className="hud-label">CLICK TO ADD</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((tag) => (
          <button
            key={tag}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(tag);
            }}
            className="cursor-pointer rounded-[6px] border border-border-default bg-bg-sidebar px-2 py-1 text-xs text-accent-blue transition hover:border-accent-blue-border hover:bg-accent-blue-soft"
          >
            #{tag}
          </button>
        ))}
      </div>
    </div>
  );
}
