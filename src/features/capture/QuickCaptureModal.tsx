import { useEffect, useRef, useState } from 'react';
import { CheckSquare, Hash, Maximize2, Send } from 'lucide-react';
import { createCapturedNote } from '../../db/repositories';
import { insertQuickCaptureSnippet } from '../../utils/textInsert';

interface QuickCaptureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenNote?: (id: number) => void;
  initialText?: string;
}

const MAX_TEXTAREA_HEIGHT_PX = 208;

/**
 * Global quick-capture modal toggled with `Ctrl/Cmd + K` or the mobile `New` button.
 * Supports auto-growing input, checklist/tag snippet insertion, automatic URL & `#tag`
 * detection, and expanding directly into the full Markdown editor.
 */
export function QuickCaptureModal({
  open,
  onOpenChange,
  onOpenNote,
  initialText = '',
}: QuickCaptureModalProps) {
  const [text, setText] = useState(initialText);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Global keyboard shortcut (Ctrl/Cmd+K to toggle, Escape to close).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Auto-grow textarea height as text changes, capped at `MAX_TEXTAREA_HEIGHT_PX`.
  useEffect(() => {
    const el = textareaRef.current;
    if (!open || !el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  }, [open, text]);

  function handleInsertSnippet(snippet: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const { nextText, nextCaret } = insertQuickCaptureSnippet(text, start, end, snippet);
    setText(nextText);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  }

  async function submitText() {
    const raw = text.trim();
    if (!raw) return;
    await createCapturedNote(raw);
    setText('');
    onOpenChange(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitText();
  }

  async function handleExpandToEditor() {
    if (!onOpenNote) return;
    const id = await createCapturedNote(text.trim());
    setText('');
    onOpenChange(false);
    onOpenNote(id);
  }

  if (!open) return null;

  return (
    <div
      onClick={() => onOpenChange(false)}
      className="fixed inset-0 z-50 flex items-start justify-center bg-bg-void/70 px-4 pt-16 backdrop-blur-xs md:pt-28"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="stark-popover w-full max-w-lg rounded-[12px] border border-border-strong bg-bg-elevated p-3 shadow-2xl"
      >
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="hud-label">QUICK.CAPTURE</span>
          <span className="hud-label">AUTO: LINK / #TAG</span>
        </div>

        <textarea
          ref={textareaRef}
          autoFocus
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submitText();
            }
          }}
          placeholder="Type a quick note, #tag, or paste URL..."
          className="max-h-52 w-full resize-none overflow-y-auto rounded-[6px] border border-border-default bg-bg-sidebar px-3 py-2 text-sm leading-relaxed text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent-blue-border focus:shadow-[0_0_0_3px_rgba(88,166,255,0.10)]"
        />

        <div className="mt-2 flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={() => handleInsertSnippet('- [ ] ')}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-[5px] border border-border-default bg-bg-sidebar px-2 font-mono text-[10px] text-text-secondary transition hover:border-border-strong hover:text-text-primary"
            title="Insert checklist item"
          >
            <CheckSquare size={11} />
            <span>- [ ]</span>
          </button>
          <button
            type="button"
            onClick={() => handleInsertSnippet('#')}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-[5px] border border-border-default bg-bg-sidebar px-2 font-mono text-[10px] text-accent-blue transition hover:border-accent-blue-border hover:bg-accent-blue-soft"
            title="Insert tag"
          >
            <Hash size={11} />
            <span>Tag</span>
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 px-1 pt-0.5">
          <div className="hidden items-center gap-3 sm:flex">
            <div className="flex items-center gap-1.5">
              <kbd className="rounded border border-border-default bg-bg-sidebar px-1.5 py-0.5 font-mono text-[9px] text-text-muted">
                ENTER
              </kbd>
              <span className="hud-label">SAVE</span>
            </div>
            <div className="flex items-center gap-1.5">
              <kbd className="rounded border border-border-default bg-bg-sidebar px-1.5 py-0.5 font-mono text-[9px] text-text-muted">
                SHIFT+ENTER
              </kbd>
              <span className="hud-label">NEWLINE</span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {onOpenNote && (
              <button
                type="button"
                onClick={handleExpandToEditor}
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-border-default bg-bg-sidebar px-2.5 text-xs font-medium text-text-secondary transition hover:border-border-strong hover:text-text-primary"
                title="Open in full Markdown editor"
              >
                <Maximize2 size={12} />
                <span>Full Editor</span>
              </button>
            )}
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-3 text-xs font-medium text-accent-blue transition hover:bg-accent-blue/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={12} />
              <span>Save</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
