// lib/aiChallenge.ts
// All Claude API interactions: challenge generation + timetable parsing.
import { CLAUDE_API_KEY, CLAUDE_MODEL } from '../constants/config';
import type { Category, Difficulty } from '../constants/theme';

// ── Types ──────────────────────────────────────────────────────────────────────
export interface Challenge {
  question: string;
  correctAnswer: string;
  wrongAnswers: [string, string, string];
  hint: string;
  tier: Difficulty;
  roastLine: string;
  successLine: string;
}

export interface TimetableEntry {
  day: string;
  startTime: string;   // "HH:MM"
  endTime: string;     // "HH:MM"
  className: string;
  location?: string;
}

// ── Challenge generation ───────────────────────────────────────────────────────
const CHALLENGE_SYSTEM = `You are a challenge generator for an alarm app. 
Return ONLY valid JSON with no markdown, no backticks, no extra text.
The JSON must match this exact schema:
{
  "question": "string — the challenge question",
  "correctAnswer": "string",
  "wrongAnswers": ["string", "string", "string"],
  "hint": "string — a short nudge if they fail twice",
  "tier": "easy|mid|unhinged",
  "roastLine": "string — funny/mean roast for wrong answer, max 12 words",
  "successLine": "string — celebratory message for correct answer, max 10 words"
}`;

const CATEGORY_PROMPTS: Record<Category, string> = {
  brainrot:   'Generate a challenge about internet meme culture, brainrot characters, NPC trends, Skibidi Toilet, sigma/rizz/gyatt terminology, or viral internet moments.',
  math:       'Generate a mental math or quick logic challenge. Could be a calculation, pattern, or brief proof concept.',
  tongue:     'Generate a tongue twister challenge — either complete the twister, identify which word is hardest to say, or spot the mistake in a common one.',
  riddles:    'Generate a cursed, absurd, or surreal riddle. The more unhinged and unexpected the answer, the better.',
  geography:  'Generate a geography challenge — capital cities, country identification, flag colours, or landmark locations.',
  popculture: 'Generate a pop culture challenge — song lyrics, movie quotes, TV show moments, celebrity facts, or viral moments.',
};

const DIFFICULTY_PROMPTS: Record<Difficulty, string> = {
  easy:     'Make this EASY — well-known, obvious, something most people aged 16-25 would know.',
  mid:      'Make this MEDIUM difficulty — requires real thought but is not obscure.',
  unhinged: 'Make this VERY HARD and chaotic — deep cuts, niche knowledge, or deliberately confusing wording. The wrong answers should look plausible.',
};

export async function generateChallenge(category: Category, difficulty: Difficulty): Promise<Challenge> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 500,
      system: CHALLENGE_SYSTEM,
      messages: [{
        role: 'user',
        content: `${CATEGORY_PROMPTS[category]} ${DIFFICULTY_PROMPTS[difficulty]}`,
      }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text ?? '';

  try {
    // Strip any accidental markdown fences
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean) as Challenge;
  } catch {
    throw new Error(`Failed to parse challenge JSON: ${text}`);
  }
}

// ── Timetable parsing ──────────────────────────────────────────────────────────
const TIMETABLE_SYSTEM = `You are a timetable parser. Extract class schedule entries from text or image.
Return ONLY a valid JSON array with no markdown, no backticks, no extra text.
Each item must match:
{
  "day": "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday",
  "startTime": "HH:MM",
  "endTime": "HH:MM",
  "className": "string",
  "location": "string or empty string"
}
If a field is missing or unclear, use empty string. Always use 24-hour time format.`;

export async function parseTimetableText(text: string): Promise<TimetableEntry[]> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 2000,
      system: TIMETABLE_SYSTEM,
      messages: [{ role: 'user', content: `Parse this timetable:\n\n${text}` }],
    }),
  });

  if (!response.ok) throw new Error(`Timetable parse failed: ${response.status}`);

  const data = await response.json();
  const raw = data.content?.[0]?.text ?? '[]';
  const clean = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(clean) as TimetableEntry[];
}

export async function parseTimetableImage(base64: string): Promise<TimetableEntry[]> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 2000,
      system: TIMETABLE_SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } },
          { type: 'text', text: 'Parse the timetable in this image.' },
        ],
      }],
    }),
  });

  if (!response.ok) throw new Error(`Image parse failed: ${response.status}`);

  const data = await response.json();
  const raw = data.content?.[0]?.text ?? '[]';
  const clean = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(clean) as TimetableEntry[];
}
