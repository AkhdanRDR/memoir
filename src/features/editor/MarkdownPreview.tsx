import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Note } from '../../types/models';

interface MarkdownPreviewProps {
  content: string;
  allNotes: Note[];
  onSelectNote?: (id: number) => void;
}

/**
 * Renders GitHub-Flavored Markdown with custom routing for internal
 * `note:` and `#Title` links so clicking them navigates inside Memoir.
 */
export function MarkdownPreview({ content, allNotes, onSelectNote }: MarkdownPreviewProps) {
  return (
    <article className="markdown-body max-w-none pt-2 text-sm">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => {
            const decoded = href ? decodeURIComponent(href) : '';
            const isInternal = decoded.startsWith('note:') || decoded.startsWith('#');
            if (isInternal && onSelectNote) {
              const targetName = decoded
                .replace(/^note:/i, '')
                .replace(/^#/, '')
                .trim()
                .toLowerCase();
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
  );
}
