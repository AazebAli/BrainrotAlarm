// lib/firebase.ts
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore, doc, setDoc, getDoc, updateDoc,
  onSnapshot, collection, addDoc, serverTimestamp,
  increment, type Unsubscribe,
} from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../constants/config';

const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];

// Simple auth — works on both web and mobile.
// Auth state won't persist across restarts (acceptable for hackathon).
// To add persistence later: npm install @react-native-async-storage/async-storage
// then use initializeAuth with getReactNativePersistence once your Firebase
// version exports it correctly.
export const auth = getAuth(app);
export const db = getFirestore(app);

export interface UserDoc {
  uid: string;
  username: string;
  challengeCategory: string;
  totalXP: number;
  streak: number;
  lastActiveDate: string;
  createdAt: number;
}

export interface AlarmDoc {
  id: string;
  uid: string;
  time: string;
  repeatDays: number[];
  difficulty: 'easy' | 'mid' | 'unhinged';
  category: string;
  label: string;
  enabled: boolean;
  notifIds: string[];
  createdAt: number | null;
}

export async function createUserDoc(uid: string, username: string) {
  await setDoc(doc(db, 'users', uid), {
    uid, username, challengeCategory: 'brainrot',
    totalXP: 0, streak: 0, lastActiveDate: '', createdAt: Date.now(),
  });
}

export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserDoc) : null;
}

export function subscribeToUserDoc(uid: string, cb: (user: UserDoc) => void): Unsubscribe {
  return onSnapshot(doc(db, 'users', uid), snap => {
    if (snap.exists()) cb(snap.data() as UserDoc);
  });
}

export async function updateUserProfile(uid: string, updates: Partial<UserDoc> & { totalXP?: number }) {
  const ref = doc(db, 'users', uid);
  if (updates.totalXP !== undefined) {
    const { totalXP, ...rest } = updates;
    await updateDoc(ref, { ...rest, totalXP: increment(totalXP) });
  } else {
    await updateDoc(ref, updates as any);
  }
}

export interface ChallengeResultDoc {
  alarmId: string; category: string; difficulty: string;
  question: string; correct: boolean; failCount: number;
  solveTimeMs: number; xpAwarded: number; timestamp?: any;
}

export async function logChallengeResult(uid: string, result: ChallengeResultDoc) {
  await addDoc(collection(db, 'users', uid, 'history'), {
    ...result, timestamp: serverTimestamp(),
  });
}