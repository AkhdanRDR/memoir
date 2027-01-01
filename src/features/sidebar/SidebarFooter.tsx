import { useRef } from 'react';
import { Download, MonitorDown, Upload } from 'lucide-react';
import { exportToJSON, importFromJSON } from '../../utils/backup';

interface SidebarFooterProps {
  canInstall: boolean;
  onInstall: () => void;
}

/**
 * Footer actions for JSON backup export/import and the optional PWA install trigger.
 */
export function SidebarFooter({ canInstall, onInstall }: SidebarFooterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border-subtle px-3 py-2.5 text-xs text-text-muted">
      <div className="flex items-center gap-3">
        <button onClick={exportToJSON} className="flex items-center gap-1 hover:text-text-primary">
          <Download size={14} /> Export
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1 hover:text-text-primary"
        >
          <Upload size={14} /> Import
        </button>
      </div>
      {canInstall && (
        <button
          onClick={onInstall}
          className="flex cursor-pointer items-center gap-1 rounded-[6px] border border-accent-blue-border bg-accent-blue-soft px-2 py-1 text-[11px] font-medium text-accent-blue transition hover:bg-accent-blue/20"
          title="Install Memoir App"
        >
          <MonitorDown size={13} /> Install
        </button>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) importFromJSON(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
