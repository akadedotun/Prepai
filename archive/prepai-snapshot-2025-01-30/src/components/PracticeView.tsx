import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaRecorder } from '../hooks/useMediaRecorder';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useWebcam } from '../hooks/useWebcam';
import { getAnswerFeedback } from '../services/gemini';
import type { QAPair, QuestionResult } from '../types';
import type { PracticeChatMessage } from '../types';

const SILENCE_MS = 2000; /* 2 sec silence before evaluating */
const INITIAL_ASSISTANT_MESSAGE =
  "When you're ready, click Start answering and speak your answer. I'll analyze it and give you feedback.";

interface PracticeViewProps {
  pairs: QAPair[];
  currentIndex: number;
  lastAttemptResult: QuestionResult | null;
  passThreshold: number;
  usedAIFormat?: boolean;
  onAnswerComplete: (spokenAnswer: string) => void;
  onNextQuestion: () => void;
  onTryAgain: () => void;
  onGoHome: () => void;
}

export function PracticeView({
  pairs,
  currentIndex,
  lastAttemptResult,
  passThreshold,
  usedAIFormat = false,
  onAnswerComplete,
  onNextQuestion,
  onTryAgain,
  onGoHome,
}: PracticeViewProps) {
  const pair = pairs[currentIndex];
  const [chatMessages, setChatMessages] = useState<PracticeChatMessage[]>([]);
  const lastAddedResultRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const {
    stream,
    error: camError,
    isLoading: camLoading,
    startCamera,
    stopCamera,
    setVideoRef,
  } = useWebcam();
  const {
    transcript,
    isListening,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: speechSupported,
  } = useSpeechRecognition();
  const { startRecording, stopRecording, isRecording } = useMediaRecorder(stream);
  const hasStartedRef = useRef(false);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset chat when question changes; add initial assistant message
  useEffect(() => {
    setChatMessages([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: INITIAL_ASSISTANT_MESSAGE,
      },
    ]);
    lastAddedResultRef.current = null;
  }, [currentIndex]);

  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      startCamera();
    }
    return () => {
      if (currentIndex >= pairs.length - 1) stopCamera();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, [startCamera, stopCamera, currentIndex, pairs.length]);

  // When we get a result, add user message then fetch AI feedback (AI handles all feedback)
  useEffect(() => {
    if (!lastAttemptResult) return;
    const key = `${lastAttemptResult.questionIndex}-${lastAttemptResult.spokenAnswer.length}-${lastAttemptResult.matchScore}`;
    if (lastAddedResultRef.current === key) return;
    lastAddedResultRef.current = key;
    const capturedIndex = lastAttemptResult.questionIndex;
    const capturedResult = lastAttemptResult;

    setChatMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: lastAttemptResult.spokenAnswer,
      },
    ]);

    getAnswerFeedback(
      lastAttemptResult.question,
      lastAttemptResult.preparedAnswer,
      lastAttemptResult.spokenAnswer,
      usedAIFormat ? 'ai' : 'manual'
    )
      .then((feedback) => {
        if (currentIndexRef.current !== capturedIndex) return;
        setChatMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: feedback,
            result: capturedResult,
          },
        ]);
      })
      .catch(() => {
        if (currentIndexRef.current !== capturedIndex) return;
        // No API key or error — fallback with buttons only
        setChatMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: `Your answer was recorded (${capturedResult.matchScore}% match). Add VITE_GEMINI_API_KEY for AI feedback.`,
            result: capturedResult,
          },
        ]);
      });
  }, [lastAttemptResult, passThreshold, usedAIFormat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, transcript]);

  // Silence detection
  useEffect(() => {
    if (!isListening || !transcript.trim()) return;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      stopListening();
      stopRecording();
      onAnswerComplete(transcript);
    }, SILENCE_MS);
    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };
  }, [transcript, isListening, stopListening, stopRecording, onAnswerComplete]);

  const handleStartAnswer = useCallback(() => {
    resetTranscript();
    startListening();
    startRecording();
  }, [resetTranscript, startListening, startRecording]);

  const error = camError ?? speechError;
  const canStart = !lastAttemptResult && !isRecording;

  return (
    <section className="practice-fullscreen">
      <div className="practice-main">
        <div className="practice-video-wrap">
          {camLoading && (
            <div className="practice-video-placeholder">Starting camera...</div>
          )}
          {error && (
            <div className="practice-video-error">
              {error}
              {!speechSupported && <p>Use Chrome for best speech recognition.</p>}
            </div>
          )}
          <video
            ref={setVideoRef}
            autoPlay
            muted
            playsInline
            className="practice-video"
            style={{ display: stream && !camLoading ? 'block' : 'none' }}
          />
        </div>

        <div className="practice-top-bar">
          <span className="practice-progress">
            Question {currentIndex + 1} of {pairs.length}
          </span>
          <h2 className="practice-question-text">{pair.question}</h2>
        </div>

        {canStart && (
          <div className="practice-start-wrap">
            <button
              className="btn-primary practice-start-btn"
              onClick={handleStartAnswer}
              disabled={!!error || camLoading}
            >
              Start answering
            </button>
          </div>
        )}

        {isListening && !lastAttemptResult && (
          <div className="practice-listening-dot" aria-live="polite" />
        )}
      </div>

      {/* Right: chat panel (always visible) */}
      <div className="practice-chat-panel">
        <div className="practice-chat-header">
          <span className="practice-chat-title">Feedback</span>
          <button type="button" className="practice-chat-go-home" onClick={onGoHome}>
            Go home
          </button>
        </div>
        <div className="practice-chat-messages">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`practice-chat-bubble practice-chat-bubble--${msg.role}`}
            >
              {msg.role === 'user' ? (
                <p className="practice-chat-bubble-text">{msg.content}</p>
              ) : msg.result ? (
                <div className="practice-chat-feedback">
                  <p className="practice-chat-bubble-text">{msg.content}</p>
                  <div className="practice-chat-actions practice-chat-actions--stacked">
                    {msg.result.matchScore >= passThreshold ? (
                      <>
                        <button className="btn-white btn-small" onClick={onNextQuestion}>
                          {currentIndex >= pairs.length - 1 ? 'See summary' : 'Go to next question'}
                        </button>
                        <button type="button" className="btn-outline-white btn-small" onClick={onTryAgain}>
                          Take it again
                        </button>
                      </>
                    ) : (
                      <button type="button" className="btn-white btn-small" onClick={onTryAgain}>
                        Try again
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="practice-chat-bubble-text">{msg.content}</p>
              )}
            </div>
          ))}
          {/* Live transcript while speaking */}
          {isRecording && transcript.trim() && (
            <div className="practice-chat-bubble practice-chat-bubble--user practice-chat-bubble--live">
              <p className="practice-chat-bubble-text">{transcript}</p>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>
    </section>
  );
}
