import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  ChevronLeft,
  Eye,
  FileText,
  Folder as FolderIcon,
  Hash,
  Link2,
  PenLine,
  Pin,
  Star,
  Trash2,
} from 'lucide-react';
import { db, type Folder, type Note } from '../db/memoirDb';
import { getFolderOptions } from '../utils/folders';

interface NoteEditorProps {
  note: Note | null;
  allNotes: Note[];
  allTags: string[];
  folders?: Folder[];
  onDelete: (id: number) => void;
  onBack?: () => void;
  onSelectNote?: (id: number) => void;
}

type SuggestKind = 'wikilink' | 'mdlink' | 'tag';

interface ActiveTrigger {
  kind: SuggestKind;
  query: string;
  start: number;
  end: number;
}

function detectTrigger(text: string, caret: number): ActiveTrigger | null {
  const before = text.slice(0, caret);

  // 1. Wiki-link: [[... (not yet closed by ]] or newline)
  const wikiMatch = before.match(/\[\[([^\]\n]*)$/);
  if (wikiMatch) {
    return {
      kind: 'wikilink',
      query: wikiMatch[1],
      start: caret - wikiMatch[0].length,
      end: caret,
    };
  }

  // 2. Markdown internal link: [label](... (not yet closed by ) or newline)
  const mdMatch = before.match(/\]\(([^)\n]*)$/);
  if (mdMatch && !/^https?:\/\//i.test(mdMatch[1])) {
    const query = mdMatch[1].replace(/^note:/i, '');
    return {
      kind: 'mdlink',
      query,
      start: caret - mdMatch[1].length,
      end: caret,
    };
  }

  // 3. Inline tag: #word preceded by start-of-text or whitespace
  const tagMatch = before.match(/(?:^|\s)#([^\s#[\]()]*)$/);
  if (tagMatch) {
    return {
      kind: 'tag',
      query: tagMatch[1],
      start: caret - tagMatch[1].length - 1,
      end: caret,
    };
  }

  return null;
}

export function NoteEditor({
  note,
  allNotes,
  allTags,
  folders = [],
  onDelete,
  onBack,
  onSelectNote,
}: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // Autocomplete state for Markdown textarea
  const [trigger, setTrigger] = useState<ActiveTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [tagInputFocused, setTagInputFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contentContainerRef = useRef<HTMLDivElement>(null);
  const loadedNoteIdRef = useRef<number | null>(null);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    if (!note?.id) {
      loadedNoteIdRef.current = null;
      isDirtyRef.current = false;
      return;
    }
    if (loadedNoteIdRef.current !== note.id) {
      loadedNoteIdRef.current = note.id;
      isDirtyRef.current = false;
      setTitle(note.title);
      setContent(note.content);
      setTagInput(note.tags.join(', '));
      setSaveStatus('saved');
      setTrigger(null);
    }
  }, [note]);

  // Persist helper (reused for debounced auto-save and immediate flush)
  useEffect(() => {
    const noteId = note?.id;
    if (!noteId || loadedNoteIdRef.current !== noteId || !isDirtyRef.current) return;

    setSaveStatus('saving');

    const saveNow = async () => {
      if (!isDirtyRef.current) return;
      isDirtyRef.current = false;
      const parsedTags = tagInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      await db.notes.update(noteId, {
        title,
        content,
        tags: parsedTags,
        updatedAt: Date.now(),
      });

      for (const name of parsedTags) {
        await db.tags.put({ name }).catch(() => {});
      }
      setSaveStatus('saved');
    };

    const timer = setTimeout(() => {
      void saveNow();
    }, 350);

    const flushOnHide = () => {
      void saveNow();
    };
    window.addEventListener('pagehide', flushOnHide);
    document.addEventListener('visibilitychange', flushOnHide);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', flushOnHide);
      document.removeEventListener('visibilitychange', flushOnHide);
    };
  }, [title, content, tagInput, note?.id]);

  const noteSuggestions = useMemo(() => {
    if (!trigger || trigger.kind === 'tag') return [];
    const q = trigger.query.trim().toLowerCase();
    return allNotes
      .filter((n) => n.id !== note?.id)
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 7);
  }, [trigger, allNotes, note?.id]);

  const inlineTagSuggestions = useMemo(() => {
    if (!trigger || trigger.kind !== 'tag') return [];
    const q = trigger.query.trim().toLowerCase();
    return allTags.filter((t) => !q || t.includes(q)).slice(0, 8);
  }, [trigger, allTags]);

  const activeItemsCount =
    trigger?.kind === 'tag' ? inlineTagSuggestions.length : noteSuggestions.length;

  const tagInputSuggestions = useMemo(() => {
    if (!tagInputFocused) return [];
    const parts = tagInput.split(',');
    const current = (parts[parts.length - 1] ?? '').trim().toLowerCase();
    const existing = new Set(
      parts
        .slice(0, -1)
        .map((p) => p.trim().toLowerCase())
        .filter(Boolean)
    );
    return allTags
      .filter((t) => !existing.has(t) && (!current || t.includes(current)))
      .slice(0, 8);
  }, [tagInput, tagInputFocused, allTags]);

  function updateTriggerFromTextarea(el: HTMLTextAreaElement) {
    const caret = el.selectionStart ?? el.value.length;
    const found = detectTrigger(el.value, caret);
    setTrigger(found);
    setActiveIndex(0);
  }

  function insertNoteSuggestion(target: Note) {
    if (!trigger) return;
    const label = target.title || 'Untitled';
    const insertion =
      trigger.kind === 'wikilink' ? `[[${label}]]` : `note:${label})`;

    const before = content.slice(0, trigger.start);
    const after = content.slice(trigger.end);
    // Avoid duplicating closing brackets/parens if already immediately ahead
    const trimmedAfter =
      trigger.kind === 'wikilink' && after.startsWith(']]')
        ? after.slice(2)
        : trigger.kind === 'mdlink' && after.startsWith(')')
          ? after.slice(1)
          : after;

    const next = `${before}${insertion}${trimmedAfter}`;
    const nextCaret = before.length + insertion.length;
    isDirtyRef.current = true;
    setContent(next);
    setTrigger(null);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  }

  function insertInlineTag(tag: string) {
    if (!trigger) return;
    const before = content.slice(0, trigger.start);
    const after = content.slice(trigger.end);
    const insertion = `#${tag} `;
    const next = `${before}${insertion}${after}`;
    const nextCaret = before.length + insertion.length;
    isDirtyRef.current = true;
    setContent(next);
    setTrigger(null);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  }

  function handleInsertTagField(tag: string) {
    const parts = tagInput
      .split(',')
      .slice(0, -1)
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    if (!parts.includes(tag)) parts.push(tag);
    isDirtyRef.current = true;
    setTagInput(`${parts.join(', ')}, `);
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!trigger || activeItemsCount === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % activeItemsCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + activeItemsCount) % activeItemsCount);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      if (trigger.kind === 'tag') {
        const picked = inlineTagSuggestions[activeIndex];
        if (picked) insertInlineTag(picked);
      } else {
        const picked = noteSuggestions[activeIndex];
        if (picked) insertNoteSuggestion(picked);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setTrigger(null);
    }
  }

  const folderOptions = useMemo(() => getFolderOptions(folders), [folders]);

  if (!note) {
    return (
      <div className="hidden flex-1 items-center justify-center text-text-muted md:flex">
        Select a note or create a new one.
      </div>
    );
  }

  const showPopup = !previewMode && trigger !== null && activeItemsCount > 0;

  return (
    <main className="flex flex-1 flex-col bg-bg-canvas">
      {/* Tactical Header Toolbar (Clean & Touch-Friendly per DESIGN.md) */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-sidebar/95 px-2.5 py-2 backdrop-blur-xs md:px-5 md:py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {onBack && (
            <button
              onClick={onBack}
              className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[6px] border border-transparent px-2 text-text-secondary transition hover:border-border-default hover:bg-bg-elevated hover:text-text-primary sm:h-8"
              aria-label="Back"
              title="Back"
            >
              <ChevronLeft size={18} />
              <span className="hidden text-xs font-medium sm:inline">Back</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 pl-1">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                saveStatus === 'saving'
                  ? 'animate-pulse bg-accent-blue'
                  : 'bg-status-optimal'
              }`}
            />
            <span className="hud-label truncate">
              {saveStatus === 'saving' ? 'SYNC' : 'READY'}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {note.isInbox && (
            <button
              onClick={() =>
                db.notes.update(note.id!, { isInbox: false, updatedAt: Date.now() })
              }
              className="flex h-9 cursor-pointer items-center gap-1 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-2.5 text-xs font-medium text-accent-blue transition hover:bg-accent-blue/20 sm:h-8"
              title="Mark triaged (remove from Inbox)"
            >
              <Check size={13} />
              <span className="hidden sm:inline">Triaged</span>
            </button>
          )}

          <button
            onClick={() => {
              setPreviewMode((p) => !p);
              setTrigger(null);
            }}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 text-xs font-medium transition sm:h-8 ${
              previewMode
                ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                : 'border-border-default bg-bg-elevated/60 text-text-secondary hover:border-border-strong hover:text-text-primary'
            }`}
            title={previewMode ? 'Switch to Edit' : 'Preview Markdown'}
          >
            {previewMode ? <PenLine size={14} /> : <Eye size={14} />}
            <span className="hidden sm:inline">{previewMode ? 'Edit' : 'Preview'}</span>
          </button>

          <button
            onClick={() => db.notes.update(note.id!, { isPinned: !note.isPinned })}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] border transition sm:h-8 sm:w-8 ${
              note.isPinned
                ? 'border-accent-blue-border bg-accent-blue-soft text-accent-blue'
                : 'border-transparent text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
            }`}
            title="Pin note"
            aria-label="Pin note"
          >
            <Pin size={15} />
          </button>

          <button
            onClick={() => db.notes.update(note.id!, { isFavorite: !note.isFavorite })}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] border transition sm:h-8 sm:w-8 ${
              note.isFavorite
                ? 'border-status-caution/40 bg-status-caution/10 text-status-caution'
                : 'border-transparent text-text-secondary hover:border-border-default hover:bg-bg-elevated hover:text-text-primary'
            }`}
            title="Favorite"
            aria-label="Favorite note"
          >
            <Star size={15} />
          </button>

          <div className="mx-1 h-4 w-px bg-border-subtle" />

          <button
            onClick={() => note.id && onDelete(note.id)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] border border-transparent text-text-muted transition hover:border-accent-red-border hover:bg-accent-red-soft hover:text-accent-red sm:h-8 sm:w-8"
            title="Delete note"
            aria-label="Delete note"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </header>

      {/* Editor / Preview Workspace */}
      <div
        ref={contentContainerRef}
        className="relative flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
      >
        <input
          value={title}
          onChange={(e) => {
            isDirtyRef.current = true;
            setTitle(e.target.value);
          }}
          placeholder="Untitled note..."
          className="bg-transparent text-2xl font-medium tracking-[-0.02em] text-text-primary outline-none placeholder:text-text-muted/60"
        />

        {/* Tags input & folder triage row */}
        <div className="relative flex flex-wrap items-center gap-2 border-b border-border-subtle pb-2">
          <div className="flex min-w-[160px] flex-1 items-center gap-1.5">
            <Hash size={12} className="shrink-0 text-text-muted" />
            <input
              value={tagInput}
              onChange={(e) => {
                isDirtyRef.current = true;
                setTagInput(e.target.value);
              }}
              onFocus={() => setTagInputFocused(true)}
              onBlur={() => setTimeout(() => setTagInputFocused(false), 140)}
              placeholder="tags: idea, dev, reference"
              className="w-full bg-transparent text-xs text-accent-blue outline-none placeholder:text-text-muted/60"
            />
          </div>

          {folderOptions.length > 0 && (
            <label className="flex shrink-0 items-center gap-1 rounded-[6px] border border-border-subtle bg-bg-sidebar px-2 py-1 text-[11px] text-text-secondary transition hover:border-border-default">
              <FolderIcon size={11} className="text-text-muted" />
              <select
                value={note.folderId ?? ''}
                onChange={(e) => {
                  const nextFolderId = e.target.value ? Number(e.target.value) : null;
                  db.notes.update(note.id!, {
                    folderId: nextFolderId,
                    ...(nextFolderId !== null ? { isInbox: false } : {}),
                    updatedAt: Date.now(),
                  });
                }}
                aria-label="Move to folder"
                className="cursor-pointer bg-transparent text-[11px] text-text-primary outline-none"
              >
                <option value="" className="bg-bg-elevated text-text-muted">
                  / (Root)
                </option>
                {folderOptions.map((f) => (
                  <option key={f.id} value={f.id} className="bg-bg-elevated text-text-primary">
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {tagInputFocused && tagInputSuggestions.length > 0 && (
            <div className="stark-popover absolute left-0 top-full z-30 mt-2 w-full max-w-md rounded-[10px] border border-border-strong bg-bg-elevated p-2 shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="hud-label">TAG.INDEX</span>
                <span className="hud-label">CLICK TO ADD</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tagInputSuggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleInsertTagField(tag);
                    }}
                    className="cursor-pointer rounded-[6px] border border-border-default bg-bg-sidebar px-2 py-1 text-xs text-accent-blue transition hover:border-accent-blue-border hover:bg-accent-blue-soft"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Obsidian-style Link / Tag Autocomplete Helper (DESIGN.md) */}
        {showPopup && trigger && (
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
                        insertInlineTag(tag);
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
                        insertNoteSuggestion(n);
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
        )}

        {previewMode ? (
          <article className="markdown-body max-w-none pt-2 text-sm">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children, ...props }) => {
                  const decoded = href ? decodeURIComponent(href) : '';
                  const isInternal = decoded.startsWith('note:') || decoded.startsWith('#');
                  if (isInternal && onSelectNote) {
                    const targetName = decoded.replace(/^note:/i, '').replace(/^#/, '').trim().toLowerCase();
                    const found = allNotes.find((n) => n.title.trim().toLowerCase() === targetName);
                    if (found?.id != null) {
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectNote(found.id!)}
                          className="cursor-pointer text-accent-blue underline underline-offset-2 hover:text-accent-blue-hover"
                        >
                          {children}
                        </button>
                      );
                    }
                  }
                  return (
                    <a href={href} target="_blank" rel="noreferrer" {...props}>
                      {children}
                    </a>
                  );
                },
              }}
            >
              {content || '*No content yet.*'}
            </ReactMarkdown>
          </article>
        ) : (
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              isDirtyRef.current = true;
              setContent(e.target.value);
              updateTriggerFromTextarea(e.target);
            }}
            onClick={(e) => updateTriggerFromTextarea(e.currentTarget)}
            onKeyUp={(e) => {
              if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
                updateTriggerFromTextarea(e.currentTarget);
              }
            }}
            onKeyDown={handleTextareaKeyDown}
            onBlur={() => setTimeout(() => setTrigger(null), 140)}
            placeholder="Start typing in Markdown... Use [[Note]] or #tag to connect ideas."
            className="flex-1 resize-none bg-transparent pt-2 font-mono text-sm leading-relaxed text-text-primary outline-none placeholder:text-text-muted/50"
          />
        )}
      </div>

      {/* Quick Insert Helper Bar for Mobile / Fast Linking */}
      {!previewMode && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle bg-bg-sidebar/90 px-3 py-1.5 md:px-5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                const el = textareaRef.current;
                if (!el) return;
                const pos = el.selectionStart ?? content.length;
                const next = `${content.slice(0, pos)}[[${content.slice(pos)}`;
                isDirtyRef.current = true;
    setContent(next);
                requestAnimationFrame(() => {
                  el.focus();
                  el.setSelectionRange(pos + 2, pos + 2);
                  updateTriggerFromTextarea(el);
                });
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
                const el = textareaRef.current;
                if (!el) return;
                const pos = el.selectionStart ?? content.length;
                const prefix = pos > 0 && !/\s/.test(content[pos - 1]) ? ' #' : '#';
                const next = `${content.slice(0, pos)}${prefix}${content.slice(pos)}`;
                isDirtyRef.current = true;
    setContent(next);
                requestAnimationFrame(() => {
                  el.focus();
                  el.setSelectionRange(pos + prefix.length, pos + prefix.length);
                  updateTriggerFromTextarea(el);
                });
              }}
              className="flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-border-default bg-bg-elevated px-2 font-mono text-[11px] text-text-secondary transition hover:border-accent-blue-border hover:text-accent-blue"
              title="Insert Tag"
            >
              <Hash size={11} /> tag
            </button>
          </div>
          <span className="hud-label hidden sm:inline">MD.READY</span>
        </div>
      )}
    </main>
  );
}
