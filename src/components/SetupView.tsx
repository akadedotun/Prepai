import { useState } from 'react';

interface SetupViewProps {
  onStart: (prompt: string, keyPoints: string, useVideo: boolean) => void;
}

export function SetupView({ onStart }: SetupViewProps) {
  const [prompt, setPrompt] = useState('');
  const [keyPoints, setKeyPoints] = useState('');
  const [useVideo, setUseVideo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = prompt.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!valid) {
      setError('Please enter what you want to practise talking about.');
      return;
    }
    onStart(prompt.trim(), keyPoints.trim(), useVideo);
  };

  return (
    <div className="setup-page">
      <header className="setup-header">
        <div className="setup-header-left">
          <div className="setup-logo">
            <span className="setup-logo-icon">P</span>
            <span className="setup-logo-text">PrepAI</span>
          </div>
        </div>
      </header>
      <main className="setup-main">
        <h1 className="setup-title">What do you want to practise?</h1>
        <p className="setup-subtitle">
          Enter a topic and optional key points. You’ll get real-time coaching as you speak.
        </p>
        <form onSubmit={handleSubmit} className="setup-form">
          <div className="setup-field">
            <label className="setup-label" htmlFor="prompt">
              What do you want to practise talking about?
            </label>
            <textarea
              id="prompt"
              className="setup-textarea"
              placeholder="Explain a project you're proud of"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              required
            />
          </div>
          <div className="setup-field">
            <label className="setup-label setup-label-optional" htmlFor="keyPoints">
              Key points I want to hit (optional)
            </label>
            <textarea
              id="keyPoints"
              className="setup-textarea"
              placeholder="e.g. Impact, team size, what you learned"
              value={keyPoints}
              onChange={(e) => setKeyPoints(e.target.value)}
              rows={3}
            />
          </div>
          <div className="setup-field setup-field-toggle">
            <label className="setup-toggle-label">
              <input
                type="checkbox"
                checked={useVideo}
                onChange={(e) => setUseVideo(e.target.checked)}
                className="setup-toggle-input"
              />
              <span className="setup-toggle-text">Include video (camera)</span>
            </label>
            <p className="setup-toggle-hint">Optional. Lets the coach see you for posture and presence. Audio-only is faster.</p>
          </div>
          {error && <p className="setup-error" role="alert">{error}</p>}
          <button type="submit" className="btn-primary setup-submit" disabled={!valid}>
            Start speaking
          </button>
        </form>
      </main>
    </div>
  );
}
