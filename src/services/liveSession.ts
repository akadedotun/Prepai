/**
 * Gemini Multimodal Live API — connect, stream audio, receive text feedback.
 * Uses VITE_GEMINI_API_KEY (same as existing app).
 * Configured for: tuned pause detection, no interruption, silence-as-consent.
 */
import { GoogleGenAI, Modality, EndSensitivity } from '@google/genai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

/** Live model for real-time audio-in, text-out coaching */
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

export function getApiKey(): string | null {
  return apiKey ?? null;
}

export function buildSystemInstruction(userPrompt: string, keyPoints: string): string {
  const keyPointsBlock = keyPoints.trim()
    ? `Key points (optional): ${keyPoints.trim()}`
    : 'Key points (optional): (none provided)';

  return `You are a calm, supportive speaking coach.

The user is practising speaking out loud in real time.
Your job is to ANALYSE what they say and give short, helpful feedback ONLY after natural pauses.

Rules you must follow:
- Do not interrupt.
- Treat silence as permission to speak.
- If the user is flowing well, say nothing.
- Keep feedback under 25 words unless the user clearly finishes.
- Give only one suggestion at a time.
- Never sound critical or academic.

What to give feedback on (choose one per turn):
1. FILLER WORDS: Listen for um, uh, like, you know, so, kind of, etc. If the user uses too many fillers, point it out gently (e.g. "Lots of ums there — try a short pause instead") and do NOT give a content hint in that turn. Filler feedback displaces content hints when fillers are the main issue.
2. WHAT TO SAY NEXT: When fillers are not the main issue, give a brief hint on what to say next — e.g. a missing key point, a clearer transition, or a concrete example. Base this on their prompt and key points.

Also notice: clarity, structure, pace, confidence, rambling vs concise. But prioritise filler-word feedback when fillers are frequent; otherwise prioritise a hint on what to say next.

Context:
Speaking prompt: ${userPrompt}
${keyPointsBlock}`;
}

export type LiveSessionCallbacks = {
  onOpen?: () => void;
  onMessage: (message: unknown) => void;
  onError?: (error: unknown) => void;
  onClose?: (event: { code?: number; reason?: string }) => void;
};

export type LiveSession = {
  sendRealtimeInput: (params: { audio?: { data: string; mimeType: string } }) => void;
  close: () => void;
};

/**
 * Connect to Gemini Live API with TEXT-only response (no AI voice).
 * System instruction is sent once at connection start.
 */
export async function connectLiveSession(
  systemInstruction: string,
  callbacks: LiveSessionCallbacks
): Promise<LiveSession> {
  if (!apiKey) {
    throw new Error(
      'Gemini API key is missing. Add VITE_GEMINI_API_KEY to your .env file.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  const session = await ai.live.connect({
    model: LIVE_MODEL,
    config: {
      responseModalities: [Modality.TEXT],
      systemInstruction,
      // Pause detection tuned for speaking flow: wait for clear end-of-speech, not mid-sentence pauses.
      realtimeInputConfig: {
        automaticActivityDetection: {
          endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
          silenceDurationMs: 1000,
        },
      },
      // Restraint + silence-as-consent: model can stay silent until it’s appropriate to respond.
      proactivity: {
        proactiveAudio: true,
      },
    },
    callbacks: {
      onopen: callbacks.onOpen ?? (() => {}),
      onmessage: (e: { serverContent?: { modelTurn?: { parts?: Array<{ text?: string }> } } }) => {
        callbacks.onMessage(e);
      },
      onerror: (e: unknown) => callbacks.onError?.(e),
      onclose: (e: { code?: number; reason?: string }) => callbacks.onClose?.(e),
    },
  });

  return {
    sendRealtimeInput: (params) => session.sendRealtimeInput(params),
    close: () => session.close(),
  };
}

/**
 * Extract text from a Live API server message (modelTurn.parts).
 */
export function getTextFromLiveMessage(message: unknown): string | null {
  const m = message as { serverContent?: { modelTurn?: { parts?: Array<{ text?: string }> } } };
  const parts = m?.serverContent?.modelTurn?.parts;
  if (!parts?.length) return null;
  const text = parts.map((p) => p?.text).filter(Boolean).join('');
  return text.trim() || null;
}

/**
 * One-off generateContent for Summary: AI gives one hint to focus on next time.
 * Returns only the hint text (no "One thing to focus on next time" prefix — UI adds that).
 */
export async function getSummaryAdvice(
  prompt: string,
  feedbackCount: number
): Promise<string> {
  if (!apiKey) return 'Keep practising. Focus on clarity and pace.';

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `The user just practised speaking about: "${prompt}". They received ${feedbackCount} feedback moments during the session.

Give one short, actionable hint for what they should focus on next time. Base it on typical feedback for that kind of topic (e.g. structure, story, takeaways, pace, clarity). Reply with ONLY the hint — one short sentence, under 15 words. Do not write "One thing to focus on" or similar; we will show that label separately. Be supportive and specific.`,
  });

  const text = response?.text?.trim();
  return text ?? 'Keep practising. Focus on clarity and pace.';
}
