import { useEffect, useState } from 'react';
import { getSummaryAdvice } from '../services/liveSession';

interface SummaryViewProps {
  prompt: string;
  feedbackCount: number;
  onPractiseAgain: () => void;
  onStartOver: () => void;
}

export function SummaryView({
  prompt,
  feedbackCount,
  onPractiseAgain,
  onStartOver,
}: SummaryViewProps) {
  const [finalMessage, setFinalMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getSummaryAdvice(prompt, feedbackCount)
      .then((text) => {
        if (!cancelled) {
          setFinalMessage(text);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFinalMessage('Keep practising. Focus on clarity and pace.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [prompt, feedbackCount]);

  return (
    <div className="summary-page">
      <div className="summary-card">
        <h1 className="summary-title">Session complete</h1>
        <div className="summary-row">
          <span className="summary-label">You practised:</span>
          <p className="summary-prompt">{prompt}</p>
        </div>
        <div className="summary-row">
          <span className="summary-label">Feedback moments:</span>
          <span className="summary-count">{feedbackCount}</span>
        </div>
        <div className="summary-final">
          <span className="summary-label">One thing to focus on next time:</span>
          {loading ? (
            <p className="summary-loading">Thinking...</p>
          ) : (
            <p className="summary-advice">{finalMessage ?? '—'}</p>
          )}
        </div>
        <div className="summary-actions">
          <button type="button" className="btn-primary" onClick={onPractiseAgain}>
            Practise again
          </button>
          <button type="button" className="btn-outline-blue" onClick={onStartOver}>
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
