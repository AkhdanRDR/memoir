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
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-xs md:pt-28">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl border border-accent-blue/40 bg-bg-sidebar p-3 shadow-2xl"
      >
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ketik catatan cepat atau paste URL... (Enter untuk simpan)"
          className="w-full bg-transparent px-2 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted"
        />
        <div className="mt-1 flex items-center justify-between border-t border-border-subtle px-2 pt-2 text-[11px] text-text-muted">
          <span>Auto-detect: Note / Link → Inbox</span>
          <span>Esc untuk tutup</span>
        </div>
      </form>
    </div>
  );
}