export interface QAPair {
  id: string;
  question: string;
  preparedAnswer: string;
}

export type DiffSegmentType = 'match' | 'missing' | 'extra';

export interface DiffSegment {
  type: DiffSegmentType;
  text: string;
}

export interface QuestionResult {
  questionIndex: number;
  question: string;
  preparedAnswer: string;
  spokenAnswer: string;
  preparedSegments: DiffSegment[];
  spokenSegments: DiffSegment[];
  matchScore: number; // 0-100
}

export type AppStep = 'setup' | 'practice' | 'feedback' | 'summary';

/** Chat message in the practice panel (ready for future AI / Gemini) */
export interface PracticeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** When present, assistant message shows system feedback (diff, score). Future: AI responses. */
  result?: QuestionResult;
}
