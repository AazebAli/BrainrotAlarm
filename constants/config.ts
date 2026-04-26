// constants/config.ts
// NOTE: All env vars are read from .env — never hardcode keys here.

export const FIREBASE_CONFIG = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY        ?? '',
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN    ?? '',
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID     ?? '',
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MSG_SENDER_ID  ?? '',
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID         ?? '',
};

// Claude API — get free trial at console.anthropic.com
// Or swap this for Groq if you have a Groq key (set EXPO_PUBLIC_GROQ_API_KEY in .env)
export const CLAUDE_API_KEY  = process.env.EXPO_PUBLIC_CLAUDE_API_KEY ?? '';
export const GROQ_API_KEY    = process.env.EXPO_PUBLIC_GROQ_API_KEY   ?? '';
export const CLAUDE_MODEL    = 'claude-sonnet-4-6';

// Alarm / challenge settings
export const VOLUME_START             = 0.4;
export const VOLUME_STEP              = 0.2;
export const VOLUME_MAX               = 1.0;
export const MAX_FAILS_BEFORE_HARDER  = 3;
export const CHALLENGE_CACHE_SIZE     = 3;
export const CACHE_TTL_MS             = 24 * 60 * 60 * 1000;

// Lead time options (minutes before class to fire alarm)
export const LEAD_TIME_OPTIONS = [15, 30, 45] as const;
export const DEFAULT_LEAD_TIME = 30;

// Set EXPO_PUBLIC_DEMO=true in .env to skip straight to alarm screen for demo
export const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO === 'true';
