// lib/scoreTracker.ts
import type { Difficulty } from '../constants/theme';

const BASE_XP: Record<Difficulty, number> = { easy: 50, mid: 120, unhinged: 300 };
const DIFFICULTY_MULT: Record<Difficulty, number> = { easy: 1, mid: 1.5, unhinged: 2.5 };

export function calculateXP(args: {
  difficulty: Difficulty;
  failCount: number;
  solveTimeMs: number;
}): number {
  const { difficulty, failCount, solveTimeMs } = args;
  const base = BASE_XP[difficulty];
  const diffMult = DIFFICULTY_MULT[difficulty];
  const secs = solveTimeMs / 1000;
  const speedMult = secs <= 10 ? 2 : secs >= 60 ? 1 : 1 + (60 - secs) / 50;
  const failPenalty = Math.max(0, 1 - failCount * 0.2);
  return Math.round(base * diffMult * speedMult * failPenalty);
}

const LEVELS = [
  { minXP: 0,     title: 'NPC',               icon: '🤖' },
  { minXP: 200,   title: 'Chronically Online', icon: '📱' },
  { minXP: 600,   title: 'Terminally Based',   icon: '🧢' },
  { minXP: 1200,  title: 'Rizz Apprentice',    icon: '✨' },
  { minXP: 2500,  title: 'Sigma Candidate',    icon: '🐺' },
  { minXP: 5000,  title: 'Gigachad Tier',      icon: '💎' },
  { minXP: 10000, title: 'Certified Brainrot', icon: '🧠' },
  { minXP: 20000, title: 'Final Boss',         icon: '👑' },
];

export function getLevelInfo(totalXP: number) {
  let levelIdx = 0;
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].minXP) { levelIdx = i; break; }
  }
  const current = LEVELS[levelIdx];
  const next = LEVELS[levelIdx + 1] ?? null;
  const xpIntoLevel = totalXP - current.minXP;
  const xpForNextLevel = next ? next.minXP - current.minXP : null;
  const progressPct = next ? Math.min(100, (xpIntoLevel / xpForNextLevel!) * 100) : 100;
  return { level: levelIdx + 1, title: current.title, icon: current.icon, xpIntoLevel, xpForNextLevel, progressPct };
}

export function updateStreak(lastActiveDate: string, currentStreak: number) {
  const today = new Date().toISOString().slice(0, 10);
  if (lastActiveDate === today) return { newStreak: currentStreak, streakBroken: false };
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (lastActiveDate === yesterday) return { newStreak: currentStreak + 1, streakBroken: false };
  return { newStreak: 1, streakBroken: true };
}
