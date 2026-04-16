import { DiffView } from './DiffView';
import type { QuestionResult } from '../types';

interface FeedbackViewProps {
  result: QuestionResult;
  isLast: boolean;
  onNext: () => void;
}

export function FeedbackView({ result, isLast, onNext }: FeedbackViewProps) {
  return (
    <section className="feedback-view">
      <div className="feedback-header">
        <span className="question-progress">
          Question {result.questionIndex + 1} — Feedback
        </span>
        <div className="score-badge" title="Match score">
          {result.matchScore}% match
        </div>
      </div>

      <div className="question-block">
        <h2>{result.question}</h2>
      </div>

      <div className="legend">
        <span className="legend-item diff-match">Memorized</span>
        <span className="legend-item diff-missing">Missed</span>
        <span className="legend-item diff-extra">Extra</span>
      </div>

      <DiffView
        preparedSegments={result.preparedSegments}
        spokenSegments={result.spokenSegments}
      />

      <div className="feedback-actions">
        <button className="btn-primary" onClick={onNext}>
          {isLast ? 'See summary' : 'Next question'}
        </button>
      </div>
    </section>
  );
}
