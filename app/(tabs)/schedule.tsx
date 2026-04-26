// app/(tabs)/schedule.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, ScrollView,
  Pressable, ActivityIndicator, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { parseTimetableText, parseTimetableImage, type TimetableEntry } from '../../lib/aiChallenge';
import { scheduleAlarm, saveAlarmToStorage } from '../../lib/alarmScheduler';
import { DEFAULT_LEAD_TIME } from '../../constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../lib/firebase';
import type { Category, Difficulty } from '../../constants/theme';
import { nanoid } from 'nanoid/non-secure';

type InputMode = 'text' | 'photo';

export default function ScheduleTab() {
  const [mode, setMode] = useState<InputMode>('text');
  const [timetableText, setTimetableText] = useState('');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<TimetableEntry[] | null>(null);
  const [leadTime, setLeadTime] = useState(DEFAULT_LEAD_TIME);
  const [confirmed, setConfirmed] = useState(false);
  const [focused, setFocused] = useState(false);

  async function handleTextParse() {
    if (!timetableText.trim()) return;
    setLoading(true);
    try {
      setEntries(await parseTimetableText(timetableText));
    } catch {
      Alert.alert('Parse failed', 'Could not read timetable. Try again or use the photo option.');
    } finally { setLoading(false); }
  }

  async function handlePhotoParse() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Camera access required'); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8, base64: true });
    if (result.canceled || !result.assets[0]?.base64) return;
    setLoading(true);
    try {
      setEntries(await parseTimetableImage(result.assets[0].base64!));
    } catch { Alert.alert('Parse failed', 'Could not read image.'); }
    finally { setLoading(false); }
  }

  async function confirmAndSchedule() {
    if (!entries) return;
    setLoading(true);
    const uid = auth.currentUser?.uid ?? 'local';
    const prefs = await AsyncStorage.getItem('nochill:prefs');
    const { category = 'brainrot', difficulty = 'mid' } = prefs ? JSON.parse(prefs) : {};
    let scheduled = 0;
    for (const entry of entries) {
      try {
        const [hh, mm] = entry.startTime.split(':').map(Number);
        const total = hh * 60 + mm - leadTime;
        if (total < 0) continue;
        const alarm: any = {
          id: nanoid(), uid,
          time: `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
          repeatDays: (['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(entry.day) >= 0)
            ? [['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(entry.day)]
            : [],
          difficulty: difficulty as Difficulty, category: category as Category,
          label: entry.className, enabled: true, notifIds: [], createdAt: Date.now(),
        };
        const notifIds = await scheduleAlarm(alarm);
        await saveAlarmToStorage({ ...alarm, notifIds });
        scheduled++;
      } catch (e) { console.warn('Failed', entry, e); }
    }
    setLoading(false);
    setConfirmed(true);
    Alert.alert('Done!', `${scheduled} alarms scheduled from your timetable.`);
  }

  function alarmTimeFor(startTime: string) {
    const [hh, mm] = startTime.split(':').map(Number);
    const total = hh * 60 + mm - leadTime;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Auto-Schedule</Text>
        <Text style={styles.headerSub}>Import your timetable once. NoChill handles the rest.</Text>
      </View>

      {/* Mode toggle */}
      <View style={styles.section}>
        <View style={styles.segmentedControl}>
          {(['text', 'photo'] as InputMode[]).map(m => (
            <Pressable
              key={m}
              style={[styles.segment, mode === m && styles.segmentActive]}
              onPress={() => setMode(m)}
            >
              <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>
                {m === 'text' ? '📋  Paste text' : '📷  Take photo'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Lead time */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Wake up how early before class?</Text>
        <View style={styles.pillRow}>
          {[15, 30, 45].map(mins => (
            <Pressable
              key={mins}
              style={[styles.leadPill, leadTime === mins && styles.leadPillActive]}
              onPress={() => setLeadTime(mins)}
            >
              <Text style={[styles.leadPillText, leadTime === mins && styles.leadPillTextActive]}>
                {mins} min
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode === 'text' ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Paste your timetable</Text>
          <TextInput
            style={[styles.textArea, focused && styles.textAreaFocused]}
            multiline
            numberOfLines={8}
            value={timetableText}
            onChangeText={setTimetableText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={"Monday 9:00-11:00 CS301 Room B12\nTuesday 14:00-16:00 MATH204 Lecture A"}
            placeholderTextColor={Colors.textMuted}
          />
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
            onPress={handleTextParse}
            disabled={loading || !timetableText.trim()}
          >
            {loading
              ? <ActivityIndicator color={Colors.textPrimary} />
              : <Text style={styles.primaryBtnText}>Extract classes with AI →</Text>
            }
          </Pressable>
        </View>
      ) : (
        <View style={styles.section}>
          <Pressable
            style={({ pressed }) => [styles.photoCard, pressed && { opacity: 0.8 }]}
            onPress={handlePhotoParse}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={Colors.primary} size="large" />
              : <>
                  <Text style={styles.photoCardIcon}>📷</Text>
                  <Text style={styles.photoCardTitle}>Photograph timetable</Text>
                  <Text style={styles.photoCardSub}>AI will extract all classes from the image</Text>
                </>
            }
          </Pressable>
        </View>
      )}

      {/* Results */}
      {entries && entries.length > 0 && (
        <View style={styles.section}>
          <View style={styles.resultsHeader}>
            <Text style={styles.sectionLabel}>Extracted classes</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{entries.length}</Text>
            </View>
          </View>

          {entries.map((e, i) => (
            <View key={i} style={styles.entryCard}>
              <View style={styles.entryLeft}>
                <Text style={styles.entryDay}>{e.day.slice(0, 3).toUpperCase()}</Text>
              </View>
              <View style={styles.entryRight}>
                <Text style={styles.entryClass}>{e.className || 'Untitled'}</Text>
                <Text style={styles.entryTime}>{e.startTime} – {e.endTime}{e.location ? `  ·  ${e.location}` : ''}</Text>
                <View style={styles.alarmChip}>
                  <Text style={styles.alarmChipText}>⏰ Alarm at {alarmTimeFor(e.startTime)}</Text>
                </View>
              </View>
            </View>
          ))}

          {!confirmed && (
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, { marginTop: Spacing.md }, pressed && { opacity: 0.85 }]}
              onPress={confirmAndSchedule}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color={Colors.textPrimary} />
                : <Text style={styles.primaryBtnText}>✓ Schedule all {entries.length} alarms</Text>
              }
            </Pressable>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    paddingHorizontal: Spacing.lg, paddingTop: 64, paddingBottom: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { color: Colors.textPrimary, fontSize: Typography['2xl'], fontWeight: '700', letterSpacing: -0.8 },
  headerSub: { color: Colors.textSecondary, fontSize: Typography.sm, marginTop: 4 },
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.lg },
  sectionLabel: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600', marginBottom: Spacing.sm, letterSpacing: 0.2 },
  segmentedControl: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: 3, gap: 3,
  },
  segment: { flex: 1, paddingVertical: 10, borderRadius: Radius.md, alignItems: 'center' },
  segmentActive: { backgroundColor: Colors.surfaceElevated },
  segmentText: { color: Colors.textMuted, fontSize: Typography.sm, fontWeight: '500' },
  segmentTextActive: { color: Colors.textPrimary, fontWeight: '600' },
  pillRow: { flexDirection: 'row', gap: Spacing.sm },
  leadPill: {
    flex: 1, paddingVertical: 10, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface, alignItems: 'center',
  },
  leadPillActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGlow },
  leadPillText: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600' },
  leadPillTextActive: { color: Colors.primary },
  textArea: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.lg, color: Colors.textPrimary,
    fontSize: Typography.sm, padding: Spacing.base,
    height: 180, textAlignVertical: 'top', lineHeight: 22, marginBottom: Spacing.sm,
  },
  textAreaFocused: { borderColor: Colors.borderFocus },
  primaryBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: 15, alignItems: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.35,
    shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  primaryBtnText: { color: Colors.textPrimary, fontWeight: '700', fontSize: Typography.base, letterSpacing: 0.2 },
  photoCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed',
    padding: Spacing['2xl'], alignItems: 'center', gap: Spacing.sm,
  },
  photoCardIcon: { fontSize: 48, marginBottom: Spacing.sm },
  photoCardTitle: { color: Colors.textPrimary, fontSize: Typography.lg, fontWeight: '600' },
  photoCardSub: { color: Colors.textSecondary, fontSize: Typography.sm, textAlign: 'center' },
  resultsHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  countBadge: {
    backgroundColor: Colors.primaryGlow, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  countText: { color: Colors.primary, fontSize: Typography.xs, fontWeight: '700' },
  entryCard: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing.sm, overflow: 'hidden',
  },
  entryLeft: {
    width: 52, backgroundColor: Colors.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', padding: Spacing.sm,
  },
  entryDay: { color: Colors.primary, fontSize: Typography.xs, fontWeight: '800', letterSpacing: 0.5 },
  entryRight: { flex: 1, padding: Spacing.md, gap: 3 },
  entryClass: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: '600' },
  entryTime: { color: Colors.textSecondary, fontSize: Typography.sm },
  alarmChip: {
    alignSelf: 'flex-start', marginTop: 4,
    backgroundColor: Colors.accentGlow, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  alarmChipText: { color: Colors.accent, fontSize: Typography.xs, fontWeight: '600' },
});
