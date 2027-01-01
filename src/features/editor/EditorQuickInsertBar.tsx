import { Hash, Link2 } from 'lucide-react';

interface EditorQuickInsertBarProps {
  onInsertWikiLink: () => void;
  onInsertTag: () => void;
}

/**
 * Bottom helper bar providing one-tap insertion of `[[ ]]` wiki-links and `#` tags.
 */
export function EditorQuickInsertBar({
  onInsertWikiLink,
  onInsertTag,
}: EditorQuickInsertBarProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle bg-bg-sidebar/90 px-3 py-1.5 md:px-5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onInsertWikiLink();
          }}
          className="flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-border-default bg-bg-elevated px-2 font-mono text-[11px] text-text-secondary transition hover:border-accent-blue-border hover:text-accent-blue"
          title="Insert Wiki-link"
        >
          <Link2 size={11} /> [[ ]]
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onInsertTag();
          }}
          className="flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-border-default bg-bg-elevated px-2 font-mono text-[11px] text-text-secondary transition hover:border-accent-blue-border hover:text-accent-blue"
          title="Insert Tag"
        >
          <Hash size={11} /> tag
        </button>
      </div>
      <span className="hud-label hidden sm:inline">MD.READY</span>
    </div>
  );
}
