import { Check, ChevronLeft, Eye, PenLine, Pin, Star, Trash2 } from 'lucide-react';
import type { Note } from '../../types/models';

interface EditorToolbarProps {
  note: Note;
  saveStatus: 'saved' | 'saving';
  previewMode: boolean;
  onBack?: () => void;
  onTriage: () => void;
  onTogglePreview: () => void;
  onTogglePin: () => void;
  onToggleFavorite: () => void;
  onDelete: () => void;
}

/**
 * Top editor toolbar containing back navigation, save status indicator,
 * inbox triage button, preview toggle, pin/favorite toggles, and delete action.
 */
export function EditorToolbar({
  note,
  saveStatus,
  previewMode,
  onBack,
  onTriage,
  onTogglePreview,
  onTogglePin,
  onToggleFavorite,
  onDelete,
}: EditorToolbarProps) {
  return (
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
            onClick={onTriage}
            className="flex h-9 cursor-pointer items-center gap-1 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-2.5 text-xs font-medium text-accent-blue transition hover:bg-accent-blue/20 sm:h-8"
            title="Mark triaged (remove from Inbox)"
          >
            <Check size={13} />
            <span className="hidden sm:inline">Triaged</span>
          </button>
        )}

        <button
          onClick={onTogglePreview}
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
          onClick={onTogglePin}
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
          onClick={onToggleFavorite}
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
          onClick={onDelete}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] border border-transparent text-text-muted transition hover:border-accent-red-border hover:bg-accent-red-soft hover:text-accent-red sm:h-8 sm:w-8"
          title="Delete note"
          aria-label="Delete note"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </header>
  );
}
