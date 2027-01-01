import { FileText, Hash, Link2 } from 'lucide-react';
import type { Note } from '../../types/models';
import type { ActiveTrigger } from './triggers';

interface AutocompletePopoverProps {
  trigger: ActiveTrigger;
  activeIndex: number;
  noteSuggestions: Note[];
  inlineTagSuggestions: string[];
  onPickNote: (note: Note) => void;
  onPickTag: (tag: string) => void;
}

/**
 * Inline Obsidian-style autocomplete listbox supporting `[[WikiLinks]]`,
 * Markdown internal links, and `#tag` completion inside the editor body.
 */
export function AutocompletePopover({
  trigger,
  activeIndex,
  noteSuggestions,
  inlineTagSuggestions,
  onPickNote,
  onPickTag,
}: AutocompletePopoverProps) {
  return (
    <div
      role="listbox"
      className="stark-popover sticky top-0 z-30 w-full max-w-lg rounded-[12px] border border-border-strong bg-bg-elevated shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-border-subtle px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          {trigger.kind === 'tag' ? (
            <Hash size={11} className="text-accent-blue" />
          ) : (
            <Link2 size={11} className="text-accent-blue" />
          )}
          <span className="hud-label">
            {trigger.kind === 'wikilink'
              ? 'LINK.WIKI'
              : trigger.kind === 'mdlink'
                ? 'LINK.MD'
                : 'TAG.SUGGEST'}
          </span>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <kbd className="rounded border border-border-default bg-bg-sidebar px-1 py-0.5 font-mono text-[9px] text-text-muted">
            ↑↓
          </kbd>
          <kbd className="rounded border border-border-default bg-bg-sidebar px-1 py-0.5 font-mono text-[9px] text-text-muted">
            ENTER
          </kbd>
          <kbd className="rounded border border-border-default bg-bg-sidebar px-1 py-0.5 font-mono text-[9px] text-text-muted">
            ESC
          </kbd>
        </div>
      </div>

      <div className="max-h-56 overflow-y-auto p-1.5">
        {trigger.kind === 'tag'
          ? inlineTagSuggestions.map((tag, i) => (
              <button
                key={tag}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPickTag(tag);
                }}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[6px] border px-2.5 py-2 text-left text-xs transition ${
                  i === activeIndex
                    ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                    : 'border-transparent text-text-primary hover:bg-bg-interactive'
                }`}
              >
                <Hash size={13} className="shrink-0 text-accent-blue" />
                <span className="font-mono">{tag}</span>
              </button>
            ))
          : noteSuggestions.map((n, i) => (
              <button
                key={n.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPickNote(n);
                }}
                className={`flex w-full cursor-pointer items-start gap-2.5 rounded-[6px] border px-2.5 py-2 text-left transition ${
                  i === activeIndex
                    ? 'border-accent-blue-border bg-accent-blue-soft'
                    : 'border-transparent hover:bg-bg-interactive'
                }`}
              >
                <FileText
                  size={14}
                  className={`mt-0.5 shrink-0 ${
                    i === activeIndex ? 'text-accent-blue' : 'text-text-muted'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-text-primary">
                    {n.title || 'Untitled'}
                  </div>
                  {n.tags.length > 0 && (
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {n.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="font-mono text-[10px] text-accent-blue/80"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            ))}
      </div>
    </div>
  );
}
