import { useCallback, useState } from 'react';
import { SetupView } from './components/SetupView';
import { PracticeView } from './components/PracticeView';
import { SummaryView } from './components/SummaryView';
import type { AppStep } from './types';
import './App.css';

export default function App() {
  const [step, setStep] = useState<AppStep>('setup');
  const [prompt, setPrompt] = useState('');
  const [keyPoints, setKeyPoints] = useState('');
  const [useVideo, setUseVideo] = useState(false);
  const [feedbackCount, setFeedbackCount] = useState(0);

  const handleStart = useCallback((p: string, k: string, video: boolean) => {
    setPrompt(p);
    setKeyPoints(k);
    setUseVideo(video);
    setFeedbackCount(0);
    setStep('practice');
  }, []);

  const handleStop = useCallback((count: number) => {
    setFeedbackCount(count);
    setStep('summary');
  }, []);

  const handlePractiseAgain = useCallback(() => {
    setStep('practice');
  }, []);

  const handleStartOver = useCallback(() => {
    setPrompt('');
    setKeyPoints('');
    setFeedbackCount(0);
    setStep('setup');
  }, []);

  const handleGoHome = useCallback(() => {
    setStep('setup');
  }, []);

  return (
    <div className={`app ${step === 'practice' ? 'practice-active' : ''} ${step === 'setup' ? 'setup-active' : ''}`}>
      {step === 'setup' && <SetupView onStart={handleStart} />}
      {step === 'practice' && (
        <PracticeView
          prompt={prompt}
          keyPoints={keyPoints}
          useVideo={useVideo}
          onStop={handleStop}
          onGoHome={handleGoHome}
        />
      )}
      {step === 'summary' && (
        <SummaryView
          prompt={prompt}
          feedbackCount={feedbackCount}
          onPractiseAgain={handlePractiseAgain}
          onStartOver={handleStartOver}
        />
      )}
    </div>
  );
}
