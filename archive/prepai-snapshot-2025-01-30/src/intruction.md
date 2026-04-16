Cursor Prompt (MVP)

You are a senior frontend engineer building an MVP web app called PrepAI.

The goal is to help users practise speaking out loud with real-time AI coaching using the Gemini Multimodal Live API.
This is live coaching, not post-recording analysis.

Core principles
	•	Feedback is on-screen text only, never AI voice.
	•	Feedback appears only after natural pauses, never mid-sentence.
	•	Coaching is minimal, supportive, and non-naggy.
	•	Silence is treated as consent to give feedback.

⸻

Tech constraints
	•	Use Vite + React + TypeScript
	•	Browser only (Chrome on macOS)
	•	Use @google/genai for Gemini Live
	•	Audio input only (no video for MVP)
	•	No backend. API key via VITE_GEMINI_API_KEY (dev only)

⸻

App structure

Single-page app with three views:
	1.	Setup
	2.	Practice
	3.	Summary

Use simple state management (React state or context).
No routing library needed.

⸻

View 1: Setup

Purpose: define what the user will speak about.

UI:
	•	Textarea: “What do you want to practise talking about?”
	•	Placeholder example: “Explain a project you’re proud of”
	•	Optional textarea: “Key points I want to hit” (free text, optional)
	•	Primary button: Start speaking

Validation:
	•	At least the main prompt must be filled.

On submit:
	•	Move to Practice view
	•	Store the prompt and optional key points in state

⸻

View 2: Practice (core MVP)

Layout:
	•	Full screen
	•	Centre: subtle “You’re live” indicator
	•	Right side: vertical chat panel for AI feedback
	•	Bottom: single button
	•	Initial: “Start speaking”
	•	While active: “Stop”

Behaviour

When user clicks Start speaking:
	1.	Request microphone access using getUserMedia
	2.	Open a WebSocket session with Gemini Live
	3.	Start streaming microphone audio:
	•	16-bit PCM
	•	16 kHz
	•	mono
	4.	Send a system instruction on connection start (see below)

No recording playback. No transcript UI.

⸻

Feedback rules (must be enforced)

The AI should:
	•	Only respond after a pause of ~1.5–2s
	•	Never respond within the first 10 seconds of speaking
	•	Never send more than one feedback message per pause
	•	Never exceed 4 feedback messages total in a session
	•	Prefer saying nothing over over-coaching

Feedback content:
	•	Max ~25 words most of the time
	•	One observation + one suggestion
	•	Always supportive
	•	No scoring
	•	No bullet lists

Feedback is rendered as:
	•	Small chat bubbles
	•	Subtle fade-in
	•	No sound
	•	No typing animation

⸻

System instruction (send once per session)
You are a calm, supportive speaking coach.

The user is practising speaking out loud in real time.
Your job is to give short, helpful coaching feedback ONLY after natural pauses.

Rules you must follow:
- Do not interrupt.
- Treat silence as permission to speak.
- If the user is flowing well, say nothing.
- Keep feedback under 25 words unless the user clearly finishes.
- Give only one suggestion at a time.
- Never sound critical or academic.

Focus on:
- Clarity
- Structure
- Pace
- Confidence
- Rambling vs concise delivery

Context:
Speaking prompt: {{USER_PROMPT}}
Key points (optional): {{KEY_POINTS}}

End of session

When user clicks Stop:
	•	Close the Live API session
	•	Show Summary view

⸻

View 3: Summary

Simple recap:
	•	Prompt practised
	•	Number of feedback moments
	•	One final AI message:
	•	“Here’s the one thing to focus on next time”

Buttons:
	•	“Practise again”
	•	“Start over”

⸻

Non-goals for MVP (do NOT build)
	•	No transcript history
	•	No filler word counts
	•	No scoring
	•	No user accounts
	•	No video
	•	No saving sessions

⸻

Output expectation

Produce:
	•	A working Vite + React app
	•	Clean, readable TypeScript
	•	Clear separation of views
	•	Basic error handling (mic denied, API error)
	•	Comments where Gemini Live streaming logic is non-obvious

Build this from scratch.
Assume Gemini Live is the core experience.
