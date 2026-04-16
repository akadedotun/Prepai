import type { QuestionResult } from '../types';

interface SummaryViewProps {
  results: QuestionResult[];
  onRestart: () => void;
}

export function SummaryView({ results, onRestart }: SummaryViewProps) {
  const avgScore =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + r.matchScore, 0) / results.length
        )
      : 0;

  return (
    <section className="summary-view">
      <h1>Session complete</h1>
      <div className="summary-score">
        <span className="score-value">{avgScore}%</span>
        <span className="score-label">average match</span>
      </div>

      <div className="summary-list">
        {results.map((r, i) => (
          <div key={i} className="summary-item">
            <div className="summary-item-header">
              <span>Question {r.questionIndex + 1}</span>
              <span className={`score-mini ${r.matchScore >= 80 ? 'good' : r.matchScore >= 50 ? 'ok' : 'low'}`}>
                {r.matchScore}%
              </span>
            </div>
            <p className="summary-question">{r.question}</p>
          </div>
        ))}
      </div>

      <button className="btn-primary" onClick={onRestart}>
        Practice again
      </button>
    </section>
  );
}
