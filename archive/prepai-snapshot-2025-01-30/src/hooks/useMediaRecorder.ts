import { useCallback, useRef, useState } from 'react';

export function useMediaRecorder(stream: MediaStream | null) {
  const [recordingState, setRecordingState] = useState<'inactive' | 'recording'>('inactive');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const startRecording = useCallback(() => {
    if (!stream) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    setRecordingState('recording');
  }, [stream]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recordingState === 'recording') {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    setRecordingState('inactive');
  }, [recordingState]);

  const clearRecording = useCallback(() => {
    setRecordedBlob(null);
    chunksRef.current = [];
  }, []);

  return {
    recordingState,
    recordedBlob,
    startRecording,
    stopRecording,
    clearRecording,
    isRecording: recordingState === 'recording',
  };
}
