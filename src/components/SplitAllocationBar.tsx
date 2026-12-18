import type { CollaboratorSplit } from '../lib/splitEngine';

interface SplitAllocationBarProps {
  collaborators: Pick<CollaboratorSplit, 'id' | 'name' | 'role' | 'bps'>[];
  compact?: boolean;
  cascading?: boolean;
}

export function SplitAllocationBar({
  collaborators,
  compact = false,
  cascading = false,
}: SplitAllocationBarProps) {
  const total = collaborators.reduce((acc, c) => acc + Math.max(0, c.bps), 0);
  const denom = total > 0 ? total : 10000;

  return (
    <div
      className="metering-trough"
      role="img"
      aria-label={`Split allocation across ${collaborators.length} collaborators totaling ${(
        total / 100
      ).toFixed(2)} percent`}
    >
      <div className={`bps-track${compact ? ' compact' : ''}`}>
        {collaborators.map((c, idx) => {
          const widthPct = Math.max(0, (c.bps / denom) * 100);
          return (
            <div
              key={c.id}
              className={`bps-segment bps-seg-${idx % 5}${cascading ? ' cascading' : ''}`}
              style={{
                width: `${widthPct}%`,
                animationDelay: cascading ? `${idx * 90}ms` : undefined,
              }}
              title={`${c.name} (${c.role}): ${(c.bps / 100).toFixed(2)}% (${c.bps} BPS)`}
            />
          );
        })}
      </div>
    </div>
  );
}
