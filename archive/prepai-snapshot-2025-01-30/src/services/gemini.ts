import {
  GoogleGenerativeAI,
  SchemaType,
  type GenerativeModel,
} from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

/** Use gemini-3-flash-preview for best 2026 experience; fallback to gemini-2.5-flash if unavailable */
const MODEL = 'gemini-2.5-flash'; // or 'gemini-3-flash-preview'

function getClient(): GoogleGenerativeAI {
  if (!apiKey) {
    throw new Error(
      'Gemini API key is missing. Add VITE_GEMINI_API_KEY to your .env file. Get a key at https://aistudio.google.com/apikey'
    );
  }
  return new GoogleGenerativeAI(apiKey);
}

/** Shared career coach model with system instruction (no repeated role in prompts) */
function getCoachModel(): GenerativeModel {
  const genAI = getClient();
  return genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction:
      'You are a supportive, high-performance career coach specializing in the STAR method. Your feedback is concise, actionable, and never exceeds 100 words.',
  });
}

/** Schema for structured question output — no regex parsing */
const questionResponseSchema = {
  type: SchemaType.OBJECT as const,
  properties: {
    questions: {
      type: SchemaType.ARRAY as const,
      items: { type: SchemaType.STRING as const },
      description: 'A list of 5 interview questions',
    },
  },
  required: ['questions'],
};

export async function suggestInterviewQuestions(
  companyName: string,
  jobDescription: string
): Promise<string[]> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: questionResponseSchema,
    },
  });

  const context =
    [companyName, jobDescription].filter(Boolean).join('\n\n') ||
    'general software/tech role';
  const prompt = `Suggest exactly 5 interview questions based on this context. The first question MUST be "Tell me about yourself" (or close variant like "Tell us about yourself") — standard for every interview. Then suggest 4 more relevant questions.

Context:
${context}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  if (!text) {
    throw new Error('No response from Gemini');
  }

  const parsed = JSON.parse(text) as { questions: unknown };
  if (!parsed?.questions || !Array.isArray(parsed.questions)) {
    throw new Error('Invalid format: expected { questions: string[] }');
  }

  let questions = parsed.questions
    .slice(0, 5)
    .map((q) => (typeof q === 'string' ? q : String(q)).trim())
    .filter(Boolean);

  // Ensure "Tell me about yourself" is always first
  const tellMeAbout = questions.find((q) =>
    /tell\s+(me|us)\s+about\s+(yourself|you)/i.test(q)
  );
  if (tellMeAbout && questions[0] !== tellMeAbout) {
    questions = [
      tellMeAbout,
      ...questions.filter((q) => q !== tellMeAbout),
    ].slice(0, 5);
  }

  return questions;
}

export async function getAnswerFormat(question: string): Promise<string> {
  const model = getCoachModel();

  const prompt = `For this interview question, provide a brief FORMAT or TEMPLATE (structure) for how to answer it. Do NOT write a full answer. Give bullet points or numbered steps showing what to include (e.g., "1. Opening statement: 2. Key example: 3. Closing:"). Keep it concise, 4-8 lines max.

Question: ${question}

Format/template:`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return text?.trim() ?? '';
}

export type FeedbackMode = 'manual' | 'ai';

export async function getAnswerFeedback(
  question: string,
  preparedAnswer: string,
  spokenAnswer: string,
  mode: FeedbackMode = 'manual'
): Promise<string> {
  const model = getCoachModel();

  const manualPrompt = `Someone wrote their own answer and practiced delivering it. Help them deliver THEIR answer the way they wrote it.

Question: ${question}

Their prepared answer (what they want to say):
${preparedAnswer}

What they actually said when practicing:
${spokenAnswer}

Give 2-4 short bullet points: what they did well, what key points they missed from their own answer, and one concrete tip to help them deliver it their way. Be flexible — they may paraphrase. Focus on capturing the essence of what they wrote. Be encouraging.`;

  const aiPrompt = `Someone is practicing with an AI-generated answer format/template. Help them match that template as closely as possible.

Question: ${question}

The AI template/structure they should follow:
${preparedAnswer}

What they actually said when practicing:
${spokenAnswer}

Give 2-4 short bullet points: how well they matched the template structure, which sections they missed or shortened, and one concrete tip to align more closely with the template. Be specific about matching the format.`;

  const prompt = mode === 'ai' ? aiPrompt : manualPrompt;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return text?.trim() ?? '';
}
