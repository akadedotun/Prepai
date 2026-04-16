/**
 * Capture microphone audio and produce 16-bit PCM, 16 kHz, mono for Gemini Live API.
 * Uses Web Audio API: resample from context sample rate (typically 48kHz) to 16kHz.
 */
const TARGET_SAMPLE_RATE = 16000;
const CHUNK_MS = 60; // Send ~60ms chunks
const TARGET_CHUNK_SAMPLES = Math.floor((TARGET_SAMPLE_RATE * CHUNK_MS) / 1000);

export type AudioCaptureCallbacks = {
  onChunk: (base64PCM: string) => void;
  onError: (error: Error) => void;
};

export type AudioCapture = {
  stop: () => void;
};

/**
 * Start capturing microphone (or audio from an existing stream), resample to 16kHz mono,
 * and call onChunk with base64-encoded 16-bit PCM (mimeType: "audio/pcm;rate=16000").
 * @param callbacks - onChunk(base64), onError(err)
 * @param existingStream - Optional. If provided and it has audio tracks, use it instead of requesting a new mic.
 */
export async function startAudioCapture(
  callbacks: AudioCaptureCallbacks,
  existingStream?: MediaStream | null
): Promise<AudioCapture> {
  const stream =
    existingStream?.getAudioTracks?.()?.length
      ? existingStream
      : await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);

  // ScriptProcessorNode: 4096 samples per call at ctx.sampleRate (e.g. 48000)
  const bufferSize = 4096;
  const processor = ctx.createScriptProcessor(bufferSize, 1, 1);
  source.connect(processor);
  processor.connect(ctx.destination);

  let inputBuffer: number[] = [];
  const inputRate = ctx.sampleRate;
  const ratio = inputRate / TARGET_SAMPLE_RATE; // e.g. 3 for 48k -> 16k

  function floatTo16Bit(float32: number): number {
    const s = Math.max(-1, Math.min(1, float32));
    return s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  function downsample(samples: Float32Array): Int16Array {
    const outLength = Math.floor(samples.length / ratio);
    const out = new Int16Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(idx0 + 1, samples.length - 1);
      const t = srcIdx - idx0;
      const v = samples[idx0] * (1 - t) + samples[idx1] * t;
      out[i] = floatTo16Bit(v);
    }
    return out;
  }

  processor.onaudioprocess = (e: AudioProcessingEvent) => {
    const input = e.inputBuffer.getChannelData(0);
    for (let i = 0; i < input.length; i++) {
      inputBuffer.push(input[i]);
    }
    while (inputBuffer.length >= ratio * TARGET_CHUNK_SAMPLES) {
      const take = Math.floor((ratio * TARGET_CHUNK_SAMPLES) / ratio) * ratio;
      const chunk = inputBuffer.splice(0, take);
      const floatSamples = new Float32Array(chunk.length);
      floatSamples.set(chunk);
      const int16 = downsample(floatSamples);
      const bytes = new Uint8Array(int16.buffer);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      callbacks.onChunk(base64);
    }
  };

  const stop = () => {
    processor.disconnect();
    source.disconnect();
    if (!existingStream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    ctx.close();
  };

  return { stop };
}
