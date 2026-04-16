# PrepAI

Practice your interview answers with real-time feedback. Load 5 Q&A pairs, answer on camera while the app transcribes your speech, then see exactly what you missed, added, or got right compared to your prepared answers.

## Features

- **5 Q&A pairs** — Enter interview questions and your prepared answers
- **Live practice** — Webcam recording and real-time speech-to-text
- **Visual feedback** — After each answer:
  - **Green** — Correctly memorized
  - **Red** — Key points you missed
  - **Yellow** — Extra content you added
- **Summary report** — Average match score and per-question breakdown

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown (e.g. http://localhost:5173). For best results use **Chrome**; speech recognition works best there.

## Build

```bash
npm run build
npm run preview   # optional: preview production build
```

## Tech

- React 19 + TypeScript + Vite
- Web Speech API (real-time transcription)
- MediaRecorder + getUserMedia (webcam + mic)
- Word-level diff for prepared vs spoken comparison
