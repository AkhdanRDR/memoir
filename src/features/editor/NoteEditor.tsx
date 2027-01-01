import { useMemo, useRef, useState } from 'react';
import { Folder as FolderIcon, Hash } from 'lucide-react';
import { updateNoteFields } from '../../db/repositories';
import { useNoteAutosave } from '../../hooks/useNoteAutosave';
import type { Folder, Note } from '../../types/models';
import { getFolderOptions } from '../../utils/folders';
import { parseTagList } from '../../utils/parsing';
import { replaceRange } from '../../utils/textInsert';
import { AutocompletePopover } from './AutocompletePopover';
import { EditorQuickInsertBar } from './EditorQuickInsertBar';
import { EditorToolbar } from './EditorToolbar';
import { MarkdownPreview } from './MarkdownPreview';
import { TagSuggestionsPopover } from './TagSuggestionsPopover';
import { detectEditorTrigger, type ActiveTrigger } from './triggers';

interface NoteEditorProps {
  note: Note | null;
  allNotes: Note[];
  allTags: string[];
  folders?: Folder[];
  onDelete: (id: number) => void;
  onBack?: () => void;
  onSelectNote?: (id: number) => void;
}

/**
 * Full-pane Markdown note editor with debounced auto-save, folder assignment,
 * tag autocomplete, inline `[[WikiLink]]` / `#tag` popovers, and GFM preview.
 */
export function NoteEditor({
  note,
  allNotes,
  allTags,
  folders = [],
  onDelete,
  onBack,
  onSelectNote,
}: NoteEditorProps) {
  const {
    title,
    content,
    tagInput,
    saveStatus,
    updateTitle,
    updateContent,
    updateTagInput,
  } = useNoteAutosave(note);

  const [previewMode, setPreviewMode] = useState(false);
  const [trigger, setTrigger] = useState<ActiveTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [tagInputFocused, setTagInputFocused] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contentContainerRef = useRef<HTMLDivElement>(null);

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
    const existing = new Set(parseTagList(parts.slice(0, -1).join(',')));
    return allTags
      .filter((t) => !existing.has(t) && (!current || t.includes(current)))
      .slice(0, 8);
  }, [tagInput, tagInputFocused, allTags]);

  const folderOptions = useMemo(() => getFolderOptions(folders), [folders]);

  function updateTriggerFromTextarea(el: HTMLTextAreaElement) {
    const caret = el.selectionStart ?? el.value.length;
    setTrigger(detectEditorTrigger(el.value, caret));
    setActiveIndex(0);
  }

  function applyContentInsertion(nextText: string, nextCaret: number, reopenTrigger = false) {
    updateContent(nextText);
    if (!reopenTrigger) setTrigger(null);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
      if (reopenTrigger) updateTriggerFromTextarea(el);
    });
  }

  function insertNoteSuggestion(target: Note) {
    if (!trigger) return;
    const label = target.title || 'Untitled';
    const insertion = trigger.kind === 'wikilink' ? `[[${label}]]` : `note:${label})`;
    const closingDelimiter = trigger.kind === 'wikilink' ? ']]' : ')';
    const { nextText, nextCaret } = replaceRange(
      content,
      trigger.start,
      trigger.end,
      insertion,
      closingDelimiter
    );
    applyContentInsertion(nextText, nextCaret);
  }

  function insertInlineTag(tag: string) {
    if (!trigger) return;
    const { nextText, nextCaret } = replaceRange(
      content,
      trigger.start,
      trigger.end,
      `#${tag} `
    );
    applyContentInsertion(nextText, nextCaret);
  }

  function handleInsertTagField(tag: string) {
    const parts = parseTagList(tagInput.split(',').slice(0, -1).join(','));
    if (!parts.includes(tag)) parts.push(tag);
    updateTagInput(`${parts.join(', ')}, `);
  }

  function handleInsertQuickWikiLink() {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? content.length;
    const next = `${content.slice(0, pos)}[[${content.slice(pos)}`;
    applyContentInsertion(next, pos + 2, true);
  }

  function handleInsertQuickTag() {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? content.length;
    const prefix = pos > 0 && !/\s/.test(content[pos - 1]) ? ' #' : '#';
    const next = `${content.slice(0, pos)}${prefix}${content.slice(pos)}`;
    applyContentInsertion(next, pos + prefix.length, true);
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

  if (!note) {
    return (
      <div className="hidden flex-1 items-center justify-center text-text-muted md:flex">
        Select a note or create a new one.
      </div>
    );
  }

  const noteId = note.id!;
  const showPopup = !previewMode && trigger !== null && activeItemsCount > 0;

  return (
    <main className="flex flex-1 flex-col bg-bg-canvas">
      <EditorToolbar
        note={note}
        saveStatus={saveStatus}
        previewMode={previewMode}
        onBack={onBack}
        onTriage={() => void updateNoteFields(noteId, { isInbox: false, updatedAt: Date.now() })}
        onTogglePreview={() => {
          setPreviewMode((p) => !p);
          setTrigger(null);
        }}
        onTogglePin={() => void updateNoteFields(noteId, { isPinned: !note.isPinned })}
        onToggleFavorite={() => void updateNoteFields(noteId, { isFavorite: !note.isFavorite })}
        onDelete={() => note.id && onDelete(note.id)}
      />

      <div
        ref={contentContainerRef}
        className="relative flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
      >
        <input
          value={title}
          onChange={(e) => updateTitle(e.target.value)}
          placeholder="Untitled note..."
          className="bg-transparent text-2xl font-medium tracking-[-0.02em] text-text-primary outline-none placeholder:text-text-muted/60"
        />

        {/* Tags input & folder triage row */}
        <div className="relative flex flex-wrap items-center gap-2 border-b border-border-subtle pb-2">
          <div className="flex min-w-[160px] flex-1 items-center gap-1.5">
            <Hash size={12} className="shrink-0 text-text-muted" />
            <input
              value={tagInput}
              onChange={(e) => updateTagInput(e.target.value)}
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
                  void updateNoteFields(noteId, {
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
            <TagSuggestionsPopover
              suggestions={tagInputSuggestions}
              onPick={handleInsertTagField}
            />
          )}
        </div>

        {showPopup && trigger && (
          <AutocompletePopover
            trigger={trigger}
            activeIndex={activeIndex}
            noteSuggestions={noteSuggestions}
            inlineTagSuggestions={inlineTagSuggestions}
            onPickNote={insertNoteSuggestion}
            onPickTag={insertInlineTag}
          />
        )}

        {previewMode ? (
          <MarkdownPreview
            content={content}
            allNotes={allNotes}
            onSelectNote={onSelectNote}
          />
        ) : (
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              updateContent(e.target.value);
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

      {!previewMode && (
        <EditorQuickInsertBar
          onInsertWikiLink={handleInsertQuickWikiLink}
          onInsertTag={handleInsertQuickTag}
        />
      )}
    </main>
  );
}
