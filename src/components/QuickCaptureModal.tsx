import { useEffect, useState } from 'react';
import { db } from '../db/memoirDb';

function extractUrl(text: string): { url?: string; domain?: string } {
  const match = text.match(/https?:\/\/[^\s]+/i);
  if (!match) return {};
  try {
    const parsed = new URL(match[0]);
    return { url: parsed.href, domain: parsed.hostname.replace(/^www\./, '') };
  } catch {
    return {};
  }
}

export function QuickCaptureModal() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = text.trim();
    if (!raw) return;

    const { url, domain } = extractUrl(raw);
    const isLink = Boolean(url);

    await db.notes.add({
      type: isLink ? 'link' : 'note',
      title: isLink ? domain || url! : raw.slice(0, 48),
      content: raw,
      url,
      domain,
      folderId: null,
      tags: isLink ? ['link'] : [],
      isFavorite: false,
      isPinned: false,
      isInbox: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    setText('');
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-bg-void/70 px-4 pt-16 backdrop-blur-xs md:pt-28">
      <form
        onSubmit={handleSubmit}
        className="stark-popover w-full max-w-lg rounded-[12px] border border-border-strong bg-bg-elevated p-3 shadow-2xl"
      >
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="hud-label">QUICK.CAPTURE</span>
          <span className="hud-label">AUTO-DETECT: NOTE / LINK</span>
        </div>
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a quick note or paste URL..."
          className="w-full rounded-[6px] border border-border-default bg-bg-sidebar px-3 py-2 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent-blue-border focus:shadow-[0_0_0_3px_rgba(88,166,255,0.10)]"
        />
        <div className="mt-2 flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-1.5">
            <kbd className="rounded border border-border-default bg-bg-sidebar px-1.5 py-0.5 font-mono text-[9px] text-text-muted">
              ENTER
            </kbd>
            <span className="hud-label">SAVE</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="rounded border border-border-default bg-bg-sidebar px-1.5 py-0.5 font-mono text-[9px] text-text-muted">
              ESC
            </kbd>
            <span className="hud-label">CLOSE</span>
          </div>
        </div>
      </form>
    </div>
  );
}