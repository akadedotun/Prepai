# PrepAI archive — 2025-01-30

Snapshot of PrepAI before trying another angle.

## What’s in this snapshot

- **Setup**: Q&A pairs, AI suggest questions, Help with answers (Gemini)
- **Practice**: Full-screen webcam, right-side Feedback chat panel, Web Speech + 2s silence → AI feedback (Gemini)
- **Summary**: Results and restart
- **UI**: Go home in chat header, white primary / white stroke buttons when passed, Try again = white button

## Restore this version

From the project root:

```bash
# Backup current state first if needed, then:
cp -R archive/prepai-snapshot-2025-01-30/* .
# Or copy only src: cp -R archive/prepai-snapshot-2025-01-30/src/* src/
```

Then `npm install` and add `.env` with `VITE_GEMINI_API_KEY` if needed.

## Tech

- React 19 + TypeScript + Vite
- `@google/generative-ai` (generateContent for suggest/format/feedback)
- Web Speech API, useWebcam, useMediaRecorder, 2s silence → onAnswerComplete
- Word-level diff + match score (85% pass threshold)
