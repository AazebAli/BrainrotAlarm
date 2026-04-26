// lib/challengeCache.ts
// Pre-fetches challenges and caches them in AsyncStorage so the alarm
// screen has something to show instantly (no API latency at 7am).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateChallenge, type Challenge } from './aiChallenge';
import { CHALLENGE_CACHE_SIZE, CACHE_TTL_MS } from '../constants/config';
import type { Category, Difficulty } from '../constants/theme';

interface CacheEntry {
  challenges: Challenge[];
  fetchedAt: number;
}

function cacheKey(alarmId: string) {
  return `nochill:cache:${alarmId}`;
}

export async function prefetchChallenges(
  alarmId: string,
  category: Category,
  difficulty: Difficulty,
): Promise<void> {
  try {
    const challenges: Challenge[] = await Promise.all(
      Array.from({ length: CHALLENGE_CACHE_SIZE }, () => generateChallenge(category, difficulty)),
    );
    const entry: CacheEntry = { challenges, fetchedAt: Date.now() };
    await AsyncStorage.setItem(cacheKey(alarmId), JSON.stringify(entry));
  } catch (e) {
    console.warn('Pre-fetch failed', e);
  }
}

export async function getChallengeForAlarm(
  alarmId: string,
  category: Category,
  difficulty: Difficulty,
): Promise<Challenge> {
  // Demo / fallback: generate live if no alarmId
  if (!alarmId || alarmId === 'demo') {
    return generateChallenge(category, difficulty);
  }

  try {
    const raw = await AsyncStorage.getItem(cacheKey(alarmId));
    if (raw) {
      const entry: CacheEntry = JSON.parse(raw);
      const age = Date.now() - entry.fetchedAt;
      if (age < CACHE_TTL_MS && entry.challenges.length > 0) {
        // Pop one challenge off the cache
        const [next, ...rest] = entry.challenges;
        await AsyncStorage.setItem(cacheKey(alarmId), JSON.stringify({ ...entry, challenges: rest }));
        return next;
      }
    }
  } catch (e) {
    console.warn('Cache read failed, falling back to live API', e);
  }

  // No cache — generate live
  return generateChallenge(category, difficulty);
}

export async function clearCacheForAlarm(alarmId: string): Promise<void> {
  await AsyncStorage.removeItem(cacheKey(alarmId));
}
