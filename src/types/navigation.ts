/**
 * UI navigation types shared across the App shell, Sidebar, and hooks.
 */

/** Active browsing target in the sidebar directory pane. */
export type ViewLocation =
  | { kind: 'folder'; folderId: number | null }
  | { kind: 'inbox' }
  | { kind: 'pinned' }
  | { kind: 'favorites' };

/** Primary view displayed on narrow/mobile viewports when no note is open. */
export type MobileView = 'list' | 'board';

/** Initial quick-capture modal state hydrated from URL query parameters. */
export interface InitialCaptureState {
  open: boolean;
  text: string;
}
