import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechResultEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechErrorEvent extends Event {
  error: string;
}

type RecognitionConstructor = new () => {
  start(): void;
  stop(): void;
  abort(): void;
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
};

const getRecognition = (): RecognitionConstructor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

const SpeechRecognitionAPI = getRecognition();

export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<InstanceType<NonNullable<typeof SpeechRecognitionAPI>> | null>(null);

  const startListening = useCallback(() => {
    const Recognition = getRecognition();
    if (!Recognition) {
      setError('Speech recognition is not supported in this browser. Try Chrome.');
      return;
    }
    setError(null);
    setTranscript('');

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    const finalTranscriptRef = { current: '' };
    recognition.onresult = (event: SpeechResultEvent) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          finalTranscriptRef.current += (finalTranscriptRef.current ? ' ' : '') + text;
        } else {
          interim += text;
        }
      }
      setTranscript(finalTranscriptRef.current + (interim ? ' ' + interim : ''));
    };

    recognition.onerror = (event: SpeechErrorEvent) => {
      if (event.error === 'not-allowed') {
        setError('Microphone access was denied.');
        stopListening();
      } else if (event.error !== 'aborted') {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.start();
    recognitionRef.current = recognition as InstanceType<NonNullable<typeof SpeechRecognitionAPI>>;
    setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
  }, []);

  return {
    transcript,
    isListening,
    error,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: !!SpeechRecognitionAPI,
  };
}
