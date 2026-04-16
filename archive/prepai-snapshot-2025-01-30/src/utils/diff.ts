import type { DiffSegment } from '../types';

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^\w]/g, '');
}

/**
 * Compare prepared answer vs spoken answer and return segments for highlighting.
 * - match: in both (GREEN)
 * - missing: in prepared only (RED)
 * - extra: in spoken only (YELLOW)
 */
export function compareAnswers(
  prepared: string,
  spoken: string
): { preparedSegments: DiffSegment[]; spokenSegments: DiffSegment[] } {
  const preparedWords = prepared.trim().split(/\s+/).filter(Boolean);
  const spokenWords = spoken.trim().split(/\s+/).filter(Boolean);

  if (preparedWords.length === 0 && spokenWords.length === 0) {
    return { preparedSegments: [], spokenSegments: [] };
  }

  const preparedNorm = preparedWords.map(normalizeWord);
  const spokenNorm = spokenWords.map(normalizeWord);

  type Op = { type: 'match' | 'missing' | 'extra'; p?: string; s?: string };
  const ops: Op[] = [];
  let j = 0;

  for (let i = 0; i < preparedWords.length; i++) {
    while (j < spokenWords.length && spokenNorm[j] !== preparedNorm[i]) {
      ops.push({ type: 'extra', s: spokenWords[j] });
      j++;
    }
    if (j < spokenWords.length) {
      ops.push({ type: 'match', p: preparedWords[i], s: spokenWords[j] });
      j++;
    } else {
      ops.push({ type: 'missing', p: preparedWords[i] });
    }
  }
  while (j < spokenWords.length) {
    ops.push({ type: 'extra', s: spokenWords[j] });
    j++;
  }

  const preparedSegments: DiffSegment[] = [];
  const spokenSegments: DiffSegment[] = [];

  for (const op of ops) {
    if (op.type === 'match' && op.p !== undefined && op.s !== undefined) {
      preparedSegments.push({ type: 'match', text: op.p });
      spokenSegments.push({ type: 'match', text: op.s });
    } else if (op.type === 'missing' && op.p !== undefined) {
      preparedSegments.push({ type: 'missing', text: op.p });
    } else if (op.type === 'extra' && op.s !== undefined) {
      spokenSegments.push({ type: 'extra', text: op.s });
    }
  }

  return { preparedSegments, spokenSegments };
}

export function computeMatchScore(preparedSegments: DiffSegment[]): number {
  if (preparedSegments.length === 0) return 100;
  const matchCount = preparedSegments.filter((s) => s.type === 'match').length;
  return Math.round((matchCount / preparedSegments.length) * 100);
}
