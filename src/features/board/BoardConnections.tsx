import type { NoteConnection } from '../../utils/connections';
import { CARD_WIDTH, PIN_OFFSET_Y, type Position } from './boardLayout';

interface BoardConnectionsProps {
  width: number;
  height: number;
  connections: NoteConnection[];
  positions: Record<number, Position>;
  hoveredId: number | null;
}

/**
 * SVG overlay rendering curved "red string" links for `[[WikiLink]]`/Markdown links
 * and dashed blue lines for shared `#tag` edges between pinned note cards.
 */
export function BoardConnections({
  width,
  height,
  connections,
  positions,
  hoveredId,
}: BoardConnectionsProps) {
  return (
    <svg width={width} height={height} className="pointer-events-none absolute inset-0">
      {connections.map((conn) => {
        const a = positions[conn.sourceId];
        const b = positions[conn.targetId];
        if (!a || !b) return null;

        const x1 = a.x + CARD_WIDTH / 2;
        const y1 = a.y + PIN_OFFSET_Y;
        const x2 = b.x + CARD_WIDTH / 2;
        const y2 = b.y + PIN_OFFSET_Y;

        const dist = Math.hypot(x2 - x1, y2 - y1);
        // Natural pinboard string sag proportional to distance.
        const sag = Math.min(55, dist * 0.14);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 + sag;

        const isHighlighted =
          hoveredId != null && (conn.sourceId === hoveredId || conn.targetId === hoveredId);
        const isDimmed = hoveredId != null && !isHighlighted;
        const isTag = conn.kind === 'tag';

        return (
          <g key={conn.id}>
            <path
              d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
              fill="none"
              stroke={isTag ? '#58A6FF' : '#D9534F'}
              strokeWidth={isHighlighted ? (isTag ? 2 : 2.6) : isTag ? 1.25 : 1.85}
              strokeDasharray={isTag ? '5 5' : undefined}
              strokeOpacity={isDimmed ? 0.12 : isHighlighted ? 0.95 : isTag ? 0.45 : 0.78}
              strokeLinecap="round"
              className="transition-[stroke-opacity,stroke-width] duration-150"
            />
            {isHighlighted && (
              <text
                x={mx}
                y={my - 4}
                textAnchor="middle"
                className="fill-text-primary font-mono text-[10px] font-medium"
                style={{ paintOrder: 'stroke', stroke: '#1D1D1B', strokeWidth: 4 }}
              >
                {conn.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
