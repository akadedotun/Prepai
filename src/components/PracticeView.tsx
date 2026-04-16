import { useCallback, useEffect, useRef, useState } from 'react';
import { connectLiveSession, getTextFromLiveMessage, buildSystemInstruction, getApiKey } from '../services/liveSession';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { startAudioCapture } from '../utils/audioCapture';
import { startVideoCapture } from '../utils/videoCapture';

const FIRST_FEEDBACK_DELAY_MS = 10000; // No feedback in first 10 seconds
const MAX_FEEDBACK_MESSAGES = 4;

export type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string };

interface PracticeViewProps {
  prompt: string;
  keyPoints: string;
  useVideo: boolean;
  onStop: (feedbackCount: number) => void;
  onGoHome: () => void;
}

export function PracticeView({ prompt, keyPoints, useVideo, onStop, onGoHome }: PracticeViewProps) {
  const [active, setActive] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const { transcript, startListening, stopListening, resetTranscript } = useSpeechRecognition();

  const sessionRef = useRef<{
    sendRealtimeInput: (p: { audio?: { data: string; mimeType: string }; video?: { data: string; mimeType: string } }) => void;
    close: () => void;
  } | null>(null);
  const audioCaptureRef = useRef<{ stop: () => void } | null>(null);
  const videoCaptureRef = useRef<{ stop: () => void } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const sessionStartTimeRef = useRef<number>(0);

  const feedbackCountRef = useRef(0);
  const transcriptRef = useRef('');
  transcriptRef.current = transcript;

  const handleStart = useCallback(async () => {
    setError(null);
    setMicError(null);
    setChatMessages([]);
    setMediaStream(null);
    feedbackCountRef.current = 0;
    sessionStartTimeRef.current = Date.now();
    resetTranscript();
    startListening();

    const apiKey = getApiKey();
    if (!apiKey) {
      setError('Add VITE_GEMINI_API_KEY to your .env file.');
      return;
    }

    try {
      const systemInstruction = buildSystemInstruction(prompt, keyPoints);

      const session = await connectLiveSession(systemInstruction, {
        onOpen: () => setActive(true),
        onMessage: (message) => {
          const elapsed = Date.now() - sessionStartTimeRef.current;
          if (elapsed < FIRST_FEEDBACK_DELAY_MS) return;
          if (feedbackCountRef.current >= MAX_FEEDBACK_MESSAGES) return;

          const text = getTextFromLiveMessage(message);
          if (!text?.trim()) return;

          feedbackCountRef.current += 1;
          const transcriptToCommit = transcriptRef.current?.trim() ?? '';
          setChatMessages((prev) => {
            const next = [...prev];
            if (transcriptToCommit) {
              next.push({ id: crypto.randomUUID(), role: 'user', content: transcriptToCommit });
            }
            next.push({ id: crypto.randomUUID(), role: 'assistant', content: text.trim() });
            return next;
          });
          resetTranscript();
        },
        onError: (err) => setError(err instanceof Error ? err.message : 'Connection error'),
        onClose: () => {},
      });

      sessionRef.current = session;

      const stream = useVideo
        ? await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        : null;

      if (useVideo && stream && videoRef.current) {
        streamRef.current = stream;
        setMediaStream(stream);
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const audioStream = useVideo && stream ? stream : null;
      const audioCapture = await startAudioCapture(
        {
          onChunk: (base64PCM) => {
            sessionRef.current?.sendRealtimeInput({
              audio: { data: base64PCM, mimeType: 'audio/pcm;rate=16000' },
            });
          },
          onError: (err) => setMicError(err.message),
        },
        audioStream
      );
      audioCaptureRef.current = audioCapture;

      if (useVideo && stream && videoRef.current) {
        const videoCapture = startVideoCapture(videoRef.current, stream, {
          onFrame: (base64JPEG) => {
            sessionRef.current?.sendRealtimeInput({
              video: { data: base64JPEG, mimeType: 'image/jpeg' },
            });
          },
          onError: (err) => setMicError(err.message),
        });
        videoCaptureRef.current = videoCapture;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session');
    }
  }, [prompt, keyPoints, useVideo]);

  const handleStop = useCallback(() => {
    stopListening();
    audioCaptureRef.current?.stop();
    audioCaptureRef.current = null;
    videoCaptureRef.current?.stop();
    videoCaptureRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMediaStream(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    sessionRef.current?.close();
    sessionRef.current = null;
    setActive(false);
    onStop(feedbackCountRef.current);
  }, [onStop, stopListening]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, transcript]);

  useEffect(() => {
    return () => {
      stopListening();
      audioCaptureRef.current?.stop();
      videoCaptureRef.current?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      sessionRef.current?.close();
    };
  }, [stopListening]);

  const displayError = error ?? micError;

  return (
    <section className="practice-fullscreen">
      <div className="practice-main">
        <div className={`practice-video-wrap ${useVideo && active ? '' : 'practice-video-wrap--audio-only'}`}>
          {!active && !displayError && (
            <div className="practice-video-placeholder">
              Click &quot;Start speaking&quot; to begin. You&apos;ll see feedback here after you speak.
            </div>
          )}
          {displayError && (
            <div className="practice-video-error">
              {displayError}
            </div>
          )}
          {useVideo && (
            <video
              ref={videoRef}
              className="practice-video"
              autoPlay
              muted
              playsInline
              style={{ display: active && mediaStream ? 'block' : 'none' }}
            />
          )}
          {active && !displayError && !(useVideo && mediaStream) && (
            <div className="practice-live-indicator">
              <span className="practice-live-dot" aria-hidden />
              <span>You&apos;re live</span>
            </div>
          )}
        </div>

        <div className="practice-bottom-bar">
          {!active ? (
            <button
              type="button"
              className="btn-primary practice-start-btn"
              onClick={handleStart}
              disabled={!!displayError}
            >
              Start speaking
            </button>
          ) : (
            <button type="button" className="btn-white practice-stop-btn" onClick={handleStop}>
              Stop
            </button>
          )}
        </div>
      </div>

      <div className="practice-chat-panel">
        <div className="practice-chat-header">
          <span className="practice-chat-title">Feedback</span>
          <button type="button" className="practice-chat-go-home" onClick={onGoHome}>
            Go home
          </button>
        </div>
        <div className="practice-chat-messages">
          {chatMessages.length === 0 && active && (
            <p className="practice-chat-placeholder">Transcription and feedback will appear here.</p>
          )}
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`practice-chat-bubble practice-chat-bubble--${msg.role} ${msg.role === 'assistant' ? 'practice-chat-bubble--fade' : ''}`}
            >
              <p className="practice-chat-bubble-text">{msg.content}</p>
            </div>
          ))}
          {active && transcript.trim() && (
            <div
              className="practice-chat-bubble practice-chat-bubble--user practice-chat-bubble--live"
              data-live-transcript
            >
              <p className="practice-chat-bubble-text">{transcript}</p>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>
    </section>
  );
}
