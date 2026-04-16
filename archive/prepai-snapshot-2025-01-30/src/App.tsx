import { useCallback, useState } from 'react';
import { SetupView } from './components/SetupView';
import { PracticeView } from './components/PracticeView';
import { SummaryView } from './components/SummaryView';
import { compareAnswers, computeMatchScore } from './utils/diff';
import type { AppStep } from './types';
import type { QAPair, QuestionResult } from './types';
import './App.css';

const PASS_THRESHOLD = 85; // Must reach this match % to advance

function createDefaultPairs(): QAPair[] {
  return [
    {
      id: crypto.randomUUID(),
      question: '',
      preparedAnswer: '',
    },
  ];
}

export default function App() {
  const [step, setStep] = useState<AppStep>('setup');
  const [pairs, setPairs] = useState<QAPair[]>(createDefaultPairs);
  const [usedAIFormat, setUsedAIFormat] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [pendingResult, setPendingResult] = useState<QuestionResult | null>(null);

  const handleStartSession = useCallback((qaPairs: QAPair[], fromAIFormat?: boolean) => {
    setPairs(qaPairs);
    setUsedAIFormat(fromAIFormat ?? false);
    setResults([]);
    setPendingResult(null);
    setCurrentQuestionIndex(0);
    setStep('practice');
  }, []);

  const handleAnswerComplete = useCallback(
    (spokenAnswer: string) => {
      const pair = pairs[currentQuestionIndex];
      const { preparedSegments, spokenSegments } = compareAnswers(
        pair.preparedAnswer,
        spokenAnswer
      );
      const matchScore = computeMatchScore(preparedSegments);
      const result: QuestionResult = {
        questionIndex: currentQuestionIndex,
        question: pair.question,
        preparedAnswer: pair.preparedAnswer,
        spokenAnswer,
        preparedSegments,
        spokenSegments,
        matchScore,
      };
      setPendingResult(result);
      // Stay on practice; overlay shows. Advance only when they pass and click Next.
    },
    [pairs, currentQuestionIndex]
  );

  const handleNextQuestion = useCallback(() => {
    if (pendingResult) {
      setResults((prev) => [...prev, pendingResult]);
      setPendingResult(null);
    }
    if (currentQuestionIndex >= pairs.length - 1) {
      setStep('summary');
    } else {
      setCurrentQuestionIndex((i) => i + 1);
    }
  }, [currentQuestionIndex, pairs.length, pendingResult]);

  const handleTryAgain = useCallback(() => {
    setPendingResult(null);
  }, []);

  const handleRestart = useCallback(() => {
    setStep('setup');
    setCurrentQuestionIndex(0);
    setResults([]);
    setPendingResult(null);
  }, []);

  return (
    <div className={`app ${step === 'practice' ? 'practice-active' : ''} ${step === 'setup' ? 'setup-active' : ''}`}>
      {step === 'setup' && (
        <SetupView initialPairs={pairs} onStart={handleStartSession} />
      )}
      {step === 'practice' && (
        <PracticeView
          pairs={pairs}
          currentIndex={currentQuestionIndex}
          lastAttemptResult={pendingResult}
          passThreshold={PASS_THRESHOLD}
          usedAIFormat={usedAIFormat}
          onAnswerComplete={handleAnswerComplete}
          onNextQuestion={handleNextQuestion}
          onTryAgain={handleTryAgain}
          onGoHome={handleRestart}
        />
      )}
      {step === 'summary' && (
        <SummaryView results={results} onRestart={handleRestart} />
      )}
    </div>
  );
}
