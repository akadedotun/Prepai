import { useState } from 'react';
import type { QAPair } from '../types';
import { suggestInterviewQuestions, getAnswerFormat } from '../services/gemini';

const DEFAULT_PAIRS: QAPair[] = [
  { id: crypto.randomUUID(), question: '', preparedAnswer: '' },
];

interface SetupViewProps {
  initialPairs?: QAPair[];
  onStart: (pairs: QAPair[], usedAIFormat?: boolean) => void;
}

export function SetupView({ initialPairs, onStart }: SetupViewProps) {
  const [pairs, setPairs] = useState<QAPair[]>(() => initialPairs ?? DEFAULT_PAIRS);
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [aiSuggestOpen, setAiSuggestOpen] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [questionsWereSuggested, setQuestionsWereSuggested] = useState(false);
  const [usedHelpWithAnswers, setUsedHelpWithAnswers] = useState(false);
  const [helpLoading, setHelpLoading] = useState(false);
  const [helpError, setHelpError] = useState<string | null>(null);

  const updatePair = (index: number, field: 'question' | 'preparedAnswer', value: string) => {
    setPairs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const removePair = (index: number) => {
    if (pairs.length <= 1) return;
    setPairs((prev) => prev.filter((_, i) => i !== index));
  };

  const addPair = () => {
    setPairs((prev) => [
      ...prev,
      { id: crypto.randomUUID(), question: '', preparedAnswer: '' },
    ]);
  };

  const validPairs = pairs.filter((p) => p.question.trim() && p.preparedAnswer.trim());
  const canStart = validPairs.length >= 1;

  const handleStart = () => {
    if (validPairs.length >= 1) onStart(validPairs, usedHelpWithAnswers);
  };

  const handleSuggestQuestions = async () => {
    setSuggestError(null);
    setSuggestLoading(true);
    try {
      const questions = await suggestInterviewQuestions(companyName, jobDescription);
      setPairs(
        questions.map((q) => ({ id: crypto.randomUUID(), question: q, preparedAnswer: '' }))
      );
      setQuestionsWereSuggested(true);
      setUsedHelpWithAnswers(false); /* New questions, answers not from AI yet */
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : 'Failed to get suggestions');
    } finally {
      setSuggestLoading(false);
    }
  };

  const handleHelpWithAnswers = async () => {
    setHelpError(null);
    setHelpLoading(true);
    try {
      const pairsWithQuestions = pairs.filter((p) => p.question.trim());
      const formats: string[] = [];
      for (const p of pairsWithQuestions) {
        const format = await getAnswerFormat(p.question);
        formats.push(format || '');
      }
      setPairs((prev) =>
        prev.map((p) => {
          const idx = pairsWithQuestions.findIndex((q) => q.id === p.id);
          if (idx >= 0 && formats[idx]) {
            return { ...p, preparedAnswer: formats[idx] };
          }
          return p;
        })
      );
      setUsedHelpWithAnswers(true);
    } catch (err) {
      setHelpError(err instanceof Error ? err.message : 'Failed to get answer formats');
    } finally {
      setHelpLoading(false);
    }
  };

  return (
    <div className="setup-page">
      {/* Header — matches Figma */}
      <header className="setup-header">
        <div className="setup-header-left">
          <div className="setup-logo">
            <span className="setup-logo-icon">P</span>
            <span className="setup-logo-text">PrepAI</span>
          </div>
        </div>
        <nav className="setup-nav">
          <a href="#" className="setup-nav-link">Practice</a>
          <a href="#" className="setup-nav-link">Question Library</a>
          <a href="#" className="setup-nav-link">History</a>
          <button type="button" className="setup-btn-pro">⚡ Go Pro</button>
          <a href="#" className="setup-nav-link setup-nav-icon">My Progress</a>
          <a href="#" className="setup-nav-link setup-nav-signout">Sign Out</a>
        </nav>
      </header>

      {/* Main content */}
      <main className="setup-main">
        <h1 className="setup-title">Prepare Your Answers</h1>
        <p className="setup-subtitle">
          Add your interview questions and prepared answers. Use + Add Interview Question to add more.
        </p>

        <section
          className={`setup-ai-suggest ${aiSuggestOpen ? 'setup-ai-suggest--open' : ''}`}
          aria-label="AI suggest questions"
        >
          <button
            type="button"
            className="setup-ai-suggest-toggle"
            onClick={() => setAiSuggestOpen((o) => !o)}
            aria-expanded={aiSuggestOpen}
          >
            <span className="setup-ai-suggest-title">Suggest questions from job context</span>
            <span className="setup-ai-suggest-chevron" aria-hidden>{aiSuggestOpen ? '▼' : '▶'}</span>
          </button>
          {aiSuggestOpen && (
            <div className="setup-ai-suggest-content">
              <p className="setup-ai-suggest-hint">Optional: paste job details to get tailored questions from Gemini AI.</p>
              {suggestError && (
                <p className="setup-ai-suggest-error" role="alert">{suggestError}</p>
              )}
              <div className="setup-ai-suggest-fields">
                <label className="setup-ai-suggest-label">
                  Company name
                  <input
                    type="text"
                    className="setup-ai-suggest-input"
                    placeholder="e.g. Acme Inc."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </label>
                <label className="setup-ai-suggest-label">
                  Job description
                  <textarea
                    className="setup-ai-suggest-textarea"
                    placeholder="Paste the job description here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={4}
                  />
                </label>
                <button
                  type="button"
                  className="setup-btn-suggest"
                  onClick={handleSuggestQuestions}
                  disabled={suggestLoading}
                >
                  {suggestLoading ? 'Suggesting…' : 'Suggest questions'}
                </button>
                {questionsWereSuggested && (
                  <>
                    {helpError && (
                      <p className="setup-ai-suggest-error" role="alert">{helpError}</p>
                    )}
                    <button
                      type="button"
                      className="setup-btn-help"
                      onClick={handleHelpWithAnswers}
                      disabled={helpLoading}
                    >
                      {helpLoading ? 'Generating…' : 'Help with answers'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        <div className="setup-qa-grid">
          {pairs.map((pair, index) => (
            <article key={pair.id} className="setup-qa-card-new">
              <div className="setup-qa-badge">{index + 1}</div>
              <div className="setup-qa-card-inner">
                <div className="setup-qa-row">
                  <div className="setup-qa-question-wrap">
                    <label className="setup-qa-label-new">Question</label>
                    <input
                      type="text"
                      className="setup-qa-question-input-new"
                      placeholder="e.g. Tell me about yourself"
                      value={pair.question}
                      onChange={(e) => updatePair(index, 'question', e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="setup-qa-delete-new"
                    onClick={() => removePair(index)}
                    disabled={pairs.length <= 1}
                    title="Remove question"
                    aria-label="Remove question"
                  >
                    <TrashIcon />
                  </button>
                </div>
                <div className="setup-qa-answer-wrap">
                  <label className="setup-qa-label-new">Perfect Answer</label>
                  <textarea
                    className="setup-qa-answer-input-new"
                    placeholder="Paste your prepared answer here..."
                    value={pair.preparedAnswer}
                    onChange={(e) => updatePair(index, 'preparedAnswer', e.target.value)}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>

        <button type="button" className="setup-add-question" onClick={addPair}>
          + Add Interview Question
        </button>

        <button
          type="button"
          className="setup-btn-begin"
          onClick={handleStart}
          disabled={!canStart}
        >
          <span className="setup-btn-begin-icon" aria-hidden>▶</span>
          Begin Practice Session &gt;
        </button>
      </main>
    </div>
  );
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M4.5 4.5V15h9V4.5M6 4.5V3h6v1.5M7.5 7.5v4.5M10.5 7.5v4.5M2.25 4.5h13.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
