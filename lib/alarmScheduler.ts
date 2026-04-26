// lib/alarmScheduler.ts
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AlarmDoc } from './firebase';
import { prefetchChallenges } from './challengeCache';
import type { Category, Difficulty } from '../constants/theme';

const STORAGE_KEY = 'nochill:alarms';
const IS_MOBILE = Platform.OS === 'ios' || Platform.OS === 'android';

// Only register handler on mobile — this line crashes on web
if (IS_MOBILE) {
  const N = require('expo-notifications');
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestAlarmPermissions(): Promise<boolean> {
  if (!IS_MOBILE) return true;
  const N = require('expo-notifications');
  const { status } = await N.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleAlarm(alarm: AlarmDoc): Promise<string[]> {
  if (!IS_MOBILE) return []; // web: no-op
  const N = require('expo-notifications');
  const [hh, mm] = alarm.time.split(':').map(Number);
  const notifIds: string[] = [];

  if (alarm.repeatDays.length === 0) {
    const trigger = new Date();
    trigger.setHours(hh, mm, 0, 0);
    if (trigger <= new Date()) trigger.setDate(trigger.getDate() + 1);
    const id = await N.scheduleNotificationAsync({
      content: buildContent(alarm),
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: trigger },
    });
    notifIds.push(id);
  } else {
    for (const weekday of alarm.repeatDays) {
      const id = await N.scheduleNotificationAsync({
        content: buildContent(alarm),
        trigger: {
          type: N.SchedulableTriggerInputTypes.WEEKLY,
          weekday: weekday + 1, hour: hh, minute: mm,
        },
      });
      notifIds.push(id);
    }
  }

  prefetchChallenges(alarm.id, alarm.category as Category, alarm.difficulty as Difficulty)
    .catch(e => console.warn('Pre-fetch failed', e));

  return notifIds;
}

function buildContent(alarm: AlarmDoc) {
  return {
    title: '⏰ NoChill — Wake up!',
    body: `Solve the challenge to dismiss. [${alarm.difficulty.toUpperCase()}]`,
    data: { alarmId: alarm.id, category: alarm.category, difficulty: alarm.difficulty },
    sound: true,
  };
}

export async function cancelAlarm(notifIds: string[]): Promise<void> {
  if (!IS_MOBILE || !notifIds.length) return;
  const N = require('expo-notifications');
  await Promise.all(notifIds.map((id: string) => N.cancelScheduledNotificationAsync(id)));
}

export async function loadAlarmsFromStorage(): Promise<AlarmDoc[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export async function saveAlarmToStorage(alarm: AlarmDoc): Promise<void> {
  const alarms = await loadAlarmsFromStorage();
  const idx = alarms.findIndex(a => a.id === alarm.id);
  if (idx >= 0) alarms[idx] = alarm; else alarms.push(alarm);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
}

export async function deleteAlarmFromStorage(id: string): Promise<void> {
  const alarms = await loadAlarmsFromStorage();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(alarms.filter(a => a.id !== id)));
}