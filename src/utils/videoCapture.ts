/**
 * Capture video frames from a MediaStream at ~1 FPS for Gemini Live API.
 * Sends JPEG images (recommended ~768x768). Live API expects ~1 FPS video input.
 */
const TARGET_SIZE = 768;
const FPS = 1;
const INTERVAL_MS = 1000 / FPS;

export type VideoCaptureCallbacks = {
  onFrame: (base64JPEG: string) => void;
  onError: (error: Error) => void;
};

export type VideoCapture = {
  stop: () => void;
};

/**
 * Start capturing frames from the video element (fed by stream) at 1 FPS.
 * Each frame is scaled to TARGET_SIZE x TARGET_SIZE, JPEG, base64.
 */
export function startVideoCapture(
  videoEl: HTMLVideoElement,
  stream: MediaStream,
  callbacks: VideoCaptureCallbacks
): VideoCapture {
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    callbacks.onError(new Error('Could not get canvas 2d context'));
    return { stop: () => {} };
  }

  let intervalId: ReturnType<typeof setInterval> | null = setInterval(() => {
    if (videoEl.readyState < 2) return;
    try {
      ctx.drawImage(videoEl, 0, 0, TARGET_SIZE, TARGET_SIZE);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const base64 = dataUrl.split(',')[1];
      if (base64) callbacks.onFrame(base64);
    } catch (err) {
      callbacks.onError(err instanceof Error ? err : new Error('Frame capture failed'));
    }
  }, INTERVAL_MS);

  const stop = () => {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    stream.getTracks().forEach((t) => t.stop());
  };

  return { stop };
}
