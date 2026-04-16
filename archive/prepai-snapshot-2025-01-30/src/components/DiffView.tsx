import type { DiffSegment } from '../types';

function SegmentSpan({ segment }: { segment: DiffSegment }) {
  const className =
    segment.type === 'match'
      ? 'diff-match'
      : segment.type === 'missing'
        ? 'diff-missing'
        : 'diff-extra';
  return <span className={className}>{segment.text} </span>;
}

export function DiffView({
  preparedSegments,
  spokenSegments,
  preparedLabel = 'Your prepared answer',
  spokenLabel = 'What you said',
}: {
  preparedSegments: DiffSegment[];
  spokenSegments: DiffSegment[];
  preparedLabel?: string;
  spokenLabel?: string;
}) {
  return (
    <div className="diff-view">
      <div className="diff-column">
        <h4>{preparedLabel}</h4>
        <div className="diff-text">
          {preparedSegments.map((s, i) => (
            <SegmentSpan key={i} segment={s} />
          ))}
        </div>
      </div>
      <div className="diff-column">
        <h4>{spokenLabel}</h4>
        <div className="diff-text">
          {spokenSegments.map((s, i) => (
            <SegmentSpan key={i} segment={s} />
          ))}
        </div>
      </div>
    </div>
  );
}
