// app/(tabs)/home.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Typography, Spacing, Radius, categoryMeta, type Category } from '../../constants/theme';
import { DEMO_MODE } from '../../constants/config';
import {
  loadAlarmsFromStorage, saveAlarmToStorage, deleteAlarmFromStorage,
  cancelAlarm, scheduleAlarm, requestAlarmPermissions,
} from '../../lib/alarmScheduler';
import type { AlarmDoc } from '../../lib/firebase';
import type { Difficulty } from '../../constants/theme';

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const DIFF_COLORS: Record<Difficulty, string> = {
  easy: Colors.easy, mid: Colors.mid, unhinged: Colors.unhinged,
};

// Safe category lookup — falls back gracefully if category string is unknown
function getCategoryMeta(cat: string) {
  return categoryMeta[cat as Category] ?? categoryMeta['brainrot'];
}

export default function HomeTab() {
  const router = useRouter();
  const [alarms, setAlarms] = useState<AlarmDoc[]>([]);
  const [permGranted, setPermGranted] = useState(false);

  useEffect(() => {
    if (DEMO_MODE) {
      router.replace('/alarm-trigger?alarmId=demo&category=brainrot&difficulty=mid');
      return;
    }
    requestAlarmPermissions().then(setPermGranted);
    loadAlarmsFromStorage().then(setAlarms);
  }, []);

  const toggleAlarm = async (alarm: AlarmDoc) => {
    let updated: AlarmDoc;
    if (alarm.enabled) {
      await cancelAlarm(alarm.notifIds);
      updated = { ...alarm, enabled: false, notifIds: [] };
    } else {
      const notifIds = await scheduleAlarm(alarm);
      updated = { ...alarm, enabled: true, notifIds };
    }
    await saveAlarmToStorage(updated);
    setAlarms(prev => prev.map(a => a.id === alarm.id ? updated : a));
  };

  const deleteAlarm = async (alarm: AlarmDoc) => {
    Alert.alert('Delete alarm?', alarm.time, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await cancelAlarm(alarm.notifIds);
          await deleteAlarmFromStorage(alarm.id);
          setAlarms(prev => prev.filter(a => a.id !== alarm.id));
        },
      },
    ]);
  };

  const renderAlarm = ({ item }: { item: AlarmDoc }) => {
    const cat = getCategoryMeta(item.category);
    return (
      <View style={styles.alarmCard}>
        <View style={styles.alarmLeft}>
          <Text style={styles.alarmTime}>{item.time}</Text>
          <View style={styles.alarmMeta}>
            <View style={[styles.pill, { backgroundColor: DIFF_COLORS[item.difficulty] + '22' }]}>
              <Text style={[styles.pillText, { color: DIFF_COLORS[item.difficulty] }]}>
                {item.difficulty}
              </Text>
            </View>
            <Text style={styles.alarmCat}>{cat.icon} {cat.label}</Text>
          </View>
          {item.repeatDays.length > 0 && (
            <View style={styles.dayRow}>
              {DAY_LABELS.map((d, i) => (
                <Text key={i} style={[styles.dayLabel, item.repeatDays.includes(i) && styles.dayActive]}>
                  {d}
                </Text>
              ))}
            </View>
          )}
        </View>
        <View style={styles.alarmRight}>
          <Switch
            value={item.enabled}
            onValueChange={() => toggleAlarm(item)}
            trackColor={{ true: Colors.primary }}
            thumbColor={Colors.textPrimary}
          />
          <Pressable onPress={() => deleteAlarm(item)} style={styles.deleteBtn}>
            <Text style={styles.deleteText}>✕</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>⏰ NoChill</Text>
      {!permGranted && (
        <View style={styles.permBanner}>
          <Text style={styles.permText}>⚠️ Notifications disabled — alarms won't fire</Text>
        </View>
      )}
      <FlatList
        data={alarms.sort((a, b) => a.time.localeCompare(b.time))}
        keyExtractor={a => a.id}
        renderItem={renderAlarm}
        ListEmptyComponent={<Text style={styles.empty}>No alarms yet. Tap + to add one.</Text>}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
      <Pressable style={styles.fab} onPress={() => router.push('/alarm-create')}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, paddingTop: 56 },
  header: { color: Colors.textPrimary, fontSize: Typography['2xl'], fontWeight: '800', paddingHorizontal: Spacing.base, marginBottom: Spacing.base },
  permBanner: { backgroundColor: Colors.danger + '22', marginHorizontal: Spacing.base, borderRadius: Radius.md, padding: Spacing.sm, marginBottom: Spacing.sm },
  permText: { color: Colors.danger, fontSize: Typography.sm },
  alarmCard: {
    backgroundColor: Colors.surface, marginHorizontal: Spacing.base, marginBottom: Spacing.sm,
    borderRadius: Radius.lg, padding: Spacing.base,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  alarmLeft: { flex: 1 },
  alarmTime: { color: Colors.textPrimary, fontSize: Typography['3xl'], fontWeight: '700', letterSpacing: -1 },
  alarmMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: 4 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full },
  pillText: { fontSize: Typography.xs, fontWeight: '700', textTransform: 'uppercase' },
  alarmCat: { color: Colors.textSecondary, fontSize: Typography.sm },
  dayRow: { flexDirection: 'row', gap: 4, marginTop: 6 },
  dayLabel: { color: Colors.textMuted, fontSize: Typography.xs, width: 20, textAlign: 'center' },
  dayActive: { color: Colors.primary, fontWeight: '700' },
  alarmRight: { alignItems: 'center', gap: Spacing.sm },
  deleteBtn: { padding: 6 },
  deleteText: { color: Colors.textMuted, fontSize: Typography.base },
  empty: { color: Colors.textMuted, textAlign: 'center', marginTop: 80, fontSize: Typography.base },
  fab: {
    position: 'absolute', bottom: 30, right: 24,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    elevation: 8,
  },
  fabText: { color: Colors.textPrimary, fontSize: 32, fontWeight: '300', lineHeight: 36 },
});
