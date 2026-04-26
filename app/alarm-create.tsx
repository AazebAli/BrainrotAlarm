// app/alarm-create.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nanoid } from 'nanoid/non-secure';
import { Colors, Typography, Spacing, Radius, categoryMeta, type Category, type Difficulty } from '../constants/theme';
import { scheduleAlarm, saveAlarmToStorage } from '../lib/alarmScheduler';
import { auth } from '../lib/firebase';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DIFFICULTIES: { value: Difficulty; label: string; color: string }[] = [
  { value: 'easy',     label: '😌 Easy',     color: Colors.easy },
  { value: 'mid',      label: '😤 Mid',      color: Colors.mid },
  { value: 'unhinged', label: '💀 Unhinged', color: Colors.unhinged },
];

// Simple time pad helper
function pad(n: number) { return String(n).padStart(2, '0'); }

export default function AlarmCreate() {
  const router = useRouter();
  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('mid');
  const [category, setCategory] = useState<Category>('brainrot');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const toggleDay = (i: number) =>
    setRepeatDays(prev => prev.includes(i) ? prev.filter(d => d !== i) : [...prev, i]);

  function adjustTime(field: 'hour' | 'minute', delta: number) {
    if (field === 'hour') setHour(h => (h + delta + 24) % 24);
    else setMinute(m => (m + delta + 60) % 60);
  }

  async function save() {
    setSaving(true);
    try {
      const uid = auth.currentUser?.uid ?? 'local';
      const timeStr = `${pad(hour)}:${pad(minute)}`;
      const alarm: any = {
        id: nanoid(),
        uid,
        time: timeStr,
        repeatDays,
        difficulty,
        category,
        label: `${categoryMeta[category].label} alarm`,
        enabled: true,
        notifIds: [],
        createdAt: Date.now(),
      };
      const notifIds = await scheduleAlarm(alarm);
      await saveAlarmToStorage({ ...alarm, notifIds });
      router.back();
    } catch (e: any) {
      Alert.alert('Failed to save alarm', e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 60 }}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>New Alarm</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Time picker — custom +/- buttons, no native module needed */}
      <View style={styles.section}>
        <Text style={styles.label}>Time</Text>
        <View style={styles.timePicker}>
          <View style={styles.timeUnit}>
            <Pressable style={styles.arrow} onPress={() => adjustTime('hour', 1)}>
              <Text style={styles.arrowText}>▲</Text>
            </Pressable>
            <Text style={styles.timeText}>{pad(hour)}</Text>
            <Pressable style={styles.arrow} onPress={() => adjustTime('hour', -1)}>
              <Text style={styles.arrowText}>▼</Text>
            </Pressable>
          </View>
          <Text style={styles.colon}>:</Text>
          <View style={styles.timeUnit}>
            <Pressable style={styles.arrow} onPress={() => adjustTime('minute', 5)}>
              <Text style={styles.arrowText}>▲</Text>
            </Pressable>
            <Text style={styles.timeText}>{pad(minute)}</Text>
            <Pressable style={styles.arrow} onPress={() => adjustTime('minute', -5)}>
              <Text style={styles.arrowText}>▼</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Difficulty */}
      <View style={styles.section}>
        <Text style={styles.label}>Difficulty</Text>
        <View style={styles.row}>
          {DIFFICULTIES.map(d => (
            <Pressable
              key={d.value}
              style={[styles.optBtn, difficulty === d.value && { borderColor: d.color, backgroundColor: d.color + '18' }]}
              onPress={() => setDifficulty(d.value)}
            >
              <Text style={[styles.optText, difficulty === d.value && { color: d.color }]}>{d.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Category */}
      <View style={styles.section}>
        <Text style={styles.label}>Challenge category</Text>
        <View style={styles.catGrid}>
          {(Object.keys(categoryMeta) as Category[]).map(cat => {
            const meta = categoryMeta[cat];
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                style={[styles.catBtn, active && { borderColor: meta.color, backgroundColor: meta.color + '18' }]}
                onPress={() => setCategory(cat)}
              >
                <Text style={styles.catIcon}>{meta.icon}</Text>
                <Text style={[styles.catLabel, active && { color: meta.color }]}>{meta.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Repeat days */}
      <View style={styles.section}>
        <Text style={styles.label}>Repeat</Text>
        <View style={styles.row}>
          {DAY_LABELS.map((d, i) => (
            <Pressable
              key={d}
              style={[styles.dayBtn, repeatDays.includes(i) && styles.dayBtnActive]}
              onPress={() => toggleDay(i)}
            >
              <Text style={[styles.dayText, repeatDays.includes(i) && styles.dayTextActive]}>
                {d.charAt(0)}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>{repeatDays.length === 0 ? 'One-time alarm' : 'Repeats weekly'}</Text>
      </View>

      <Pressable style={styles.saveBtn} onPress={save} disabled={saving}>
        {saving ? <ActivityIndicator color={Colors.textPrimary} /> : <Text style={styles.saveBtnText}>Set Alarm ⏰</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, paddingTop: 56 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.base, marginBottom: Spacing.lg },
  back: { color: Colors.primary, fontSize: Typography.base },
  title: { color: Colors.textPrimary, fontSize: Typography.lg, fontWeight: '800' },
  section: { marginHorizontal: Spacing.base, marginBottom: Spacing.lg },
  label: { color: Colors.textMuted, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: Spacing.sm },
  timePicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, gap: Spacing.lg },
  timeUnit: { alignItems: 'center', gap: Spacing.sm },
  timeText: { color: Colors.textPrimary, fontSize: Typography['3xl'], fontWeight: '700', letterSpacing: -1, width: 72, textAlign: 'center' },
  colon: { color: Colors.textPrimary, fontSize: Typography['3xl'], fontWeight: '700', marginBottom: 4 },
  arrow: { padding: Spacing.sm },
  arrowText: { color: Colors.textSecondary, fontSize: Typography.lg },
  row: { flexDirection: 'row', gap: Spacing.sm },
  optBtn: { flex: 1, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  optText: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  catBtn: { width: '30%', padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', gap: 4 },
  catIcon: { fontSize: 22 },
  catLabel: { color: Colors.textSecondary, fontSize: Typography.xs, fontWeight: '600', textAlign: 'center' },
  dayBtn: { flex: 1, aspectRatio: 1, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  dayBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dayText: { color: Colors.textMuted, fontSize: Typography.xs, fontWeight: '700' },
  dayTextActive: { color: Colors.textPrimary },
  hint: { color: Colors.textMuted, fontSize: Typography.xs, marginTop: Spacing.sm },
  saveBtn: { marginHorizontal: Spacing.base, backgroundColor: Colors.primary, borderRadius: Radius.lg, padding: Spacing.base, alignItems: 'center' },
  saveBtnText: { color: Colors.textPrimary, fontWeight: '800', fontSize: Typography.md },
});
