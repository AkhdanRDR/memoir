import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Eye, PenLine, Pin, Star, Trash2, ChevronLeft } from 'lucide-react';
import { db, type Note } from '../db/memoirDb';

interface NoteEditorProps {
  note: Note | null;
  onDelete: (id: number) => void;
  onBack?: () => void;
}

export function NoteEditor({ note, onDelete, onBack }: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setTagInput(note.tags.join(', '));
    }
  }, [note?.id]);

  // Auto-save dengan debounce 400ms
  useEffect(() => {
    if (!note?.id) return;
    setSaveStatus('saving');

    const timer = setTimeout(async () => {
      const parsedTags = tagInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      await db.notes.update(note.id!, {
        title,
        content,
        tags: parsedTags,
        updatedAt: Date.now(),
      });

      // Sinkronkan ke tabel tags
      for (const name of parsedTags) {
        await db.tags.put({ name }).catch(() => {});
      }
      setSaveStatus('saved');
    }, 400);

    return () => clearTimeout(timer);
  }, [title, content, tagInput, note?.id]);

  if (!note) {
    return (
      <div className="hidden flex-1 items-center justify-center text-text-muted md:flex">
        Pilih catatan atau buat Quick Note baru.
      </div>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-bg-base">
      <header className="flex items-center justify-between border-b border-border-subtle px-3 py-2.5 md:px-5 md:py-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              onClick={onBack}
              className="rounded-md p-1.5 text-text-muted hover:bg-bg-elevated hover:text-text-primary md:hidden"
              aria-label="Kembali ke daftar"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <span className="text-[11px] tracking-wide text-text-muted uppercase md:text-xs">
            {saveStatus === 'saving' ? 'Syncing...' : 'Local Ready'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreviewMode((p) => !p)}
            className="rounded-md px-2.5 py-1.5 text-xs text-text-muted hover:bg-bg-elevated hover:text-text-primary"
            title="Toggle Markdown Preview"
          >
            {previewMode ? <PenLine size={16} /> : <Eye size={16} />}
          </button>
          <button
            onClick={() =>
              db.notes.update(note.id!, { isPinned: !note.isPinned })
            }
            className={`rounded-md p-1.5 ${
              note.isPinned ? 'text-accent-blue' : 'text-text-muted hover:text-text-primary'
            }`}
            title="Pin note"
          >
            <Pin size={16} />
          </button>
          <button
            onClick={() =>
              db.notes.update(note.id!, { isFavorite: !note.isFavorite })
            }
            className={`rounded-md p-1.5 ${
              note.isFavorite ? 'text-amber-400' : 'text-text-muted hover:text-text-primary'
            }`}
            title="Favorite"
          >
            <Star size={16} />
          </button>
          <button
            onClick={() => note.id && onDelete(note.id)}
            className="rounded-md p-1.5 text-text-muted hover:text-accent-red"
            title="Delete note"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled note..."
          className="bg-transparent text-2xl font-semibold text-text-primary outline-none placeholder:text-text-muted/60"
        />
        <input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          placeholder="tags: idea, dev, reference"
          className="border-b border-border-subtle bg-transparent pb-2 text-xs text-accent-blue outline-none placeholder:text-text-muted/60"
        />

        {previewMode ? (
          <article className="prose prose-invert max-w-none pt-2 text-sm leading-relaxed text-text-primary">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content || '*Tidak ada konten.*'}
            </ReactMarkdown>
          </article>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Mulai mengetik dengan Markdown..."
            className="flex-1 resize-none bg-transparent pt-2 font-mono text-sm leading-relaxed text-text-primary outline-none placeholder:text-text-muted/50"
          />
        )}
      </div>
    </main>
  );
}