import { useEffect, useRef, useState } from 'react';
import { saveNoteContent } from '../db/repositories';
import type { Note } from '../types/models';
import { parseTagList } from '../utils/parsing';

const AUTOSAVE_DELAY_MS = 350;

/**
 * Manages controlled editor fields (`title`, `content`, `tagInput`) with debounced
 * IndexedDB auto-saving and immediate flushing on `pagehide` / `visibilitychange`.
 *
 * Uses refs (`loadedNoteIdRef`, `isDirtyRef`) so switching notes loads fresh state
 * without triggering a spurious write of the previous note's values.
 */
export function useNoteAutosave(note: Note | null) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  const loadedNoteIdRef = useRef<number | null>(null);
  const isDirtyRef = useRef(false);

  // Sync local draft state only when the selected note ID changes.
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
    }
  }, [note]);

  // Debounced auto-save with immediate flush when tab is hidden or navigated away.
  useEffect(() => {
    const noteId = note?.id;
    if (!noteId || loadedNoteIdRef.current !== noteId || !isDirtyRef.current) return;

    setSaveStatus('saving');

    const saveNow = async () => {
      if (!isDirtyRef.current) return;
      isDirtyRef.current = false;
      await saveNoteContent(noteId, {
        title,
        content,
        tags: parseTagList(tagInput),
      });
      setSaveStatus('saved');
    };

    const timer = setTimeout(() => {
      void saveNow();
    }, AUTOSAVE_DELAY_MS);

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

  function updateTitle(next: string) {
    isDirtyRef.current = true;
    setTitle(next);
  }

  function updateContent(next: string) {
    isDirtyRef.current = true;
    setContent(next);
  }

  function updateTagInput(next: string) {
    isDirtyRef.current = true;
    setTagInput(next);
  }

  return {
    title,
    content,
    tagInput,
    saveStatus,
    updateTitle,
    updateContent,
    updateTagInput,
  };
}
