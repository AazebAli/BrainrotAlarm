// app/(tabs)/stats.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { getLevelInfo } from '../../lib/scoreTracker';
import { subscribeToUserDoc, auth, type UserDoc, db } from '../../lib/firebase';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';

interface HistoryEntry {
  question: string; category: string; difficulty: string;
  correct: boolean; failCount: number; solveTimeMs: number; xpAwarded: number;
}

export default function StatsTab() {
  const [user, setUser] = useState<UserDoc | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const unsub = subscribeToUserDoc(uid, setUser);
    const q = query(collection(db, 'users', uid, 'history'), orderBy('timestamp', 'desc'), limit(20));
    getDocs(q).then(snap => setHistory(snap.docs.map(d => d.data() as HistoryEntry)));
    return () => unsub();
  }, []);

  if (!user) return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Stats</Text>
      </View>
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyTitle}>No data yet</Text>
        <Text style={styles.emptySub}>Solve your first challenge to see stats</Text>
      </View>
    </View>
  );

  const levelInfo = getLevelInfo(user.totalXP);
  const totalSolved = history.filter(h => h.correct).length;
  const accuracy = history.length > 0 ? Math.round((totalSolved / history.length) * 100) : 0;
  const avgSolve = history.length > 0
    ? Math.round(history.reduce((s, h) => s + h.solveTimeMs, 0) / history.length / 1000) : 0;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Stats</Text>
        <Text style={styles.headerSub}>Your brainrot progress</Text>
      </View>

      {/* Level card */}
      <View style={styles.levelCard}>
        <View style={styles.levelTop}>
          <View>
            <Text style={styles.levelLabel}>CURRENT LEVEL</Text>
            <Text style={styles.levelTitle}>{levelInfo.icon} {levelInfo.title}</Text>
          </View>
          <View style={styles.xpBadge}>
            <Text style={styles.xpBadgeText}>{user.totalXP.toLocaleString()}</Text>
            <Text style={styles.xpBadgeLabel}>XP</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${levelInfo.progressPct}%` as any }]} />
        </View>

        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>Level {levelInfo.level}</Text>
          {levelInfo.xpForNextLevel && (
            <Text style={styles.progressLabel}>
              {levelInfo.xpIntoLevel} / {levelInfo.xpForNextLevel} XP
            </Text>
          )}
        </View>
      </View>

      {/* Metric grid */}
      <View style={styles.metricGrid}>
        <MetricCard label="Streak" value={`${user.streak}`} unit="days" color={Colors.warning} icon="🔥" />
        <MetricCard label="Accuracy" value={`${accuracy}`} unit="%" color={Colors.success} icon="🎯" />
        <MetricCard label="Avg solve" value={`${avgSolve}`} unit="sec" color={Colors.accent} icon="⚡" />
        <MetricCard label="Solved" value={`${totalSolved}`} unit="total" color={Colors.primary} icon="✅" />
      </View>

      {/* History */}
      {history.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Recent challenges</Text>
          {history.slice(0, 10).map((h, i) => (
            <View key={i} style={styles.histRow}>
              <View style={[styles.histDot, { backgroundColor: h.correct ? Colors.success : Colors.danger }]} />
              <View style={styles.histContent}>
                <Text style={styles.histQ} numberOfLines={1}>{h.question}</Text>
                <Text style={styles.histMeta}>
                  {h.category} · {h.difficulty} · {Math.round(h.solveTimeMs / 1000)}s
                  {h.xpAwarded > 0 ? ` · +${h.xpAwarded} XP` : ''}
                </Text>
              </View>
              <Text style={[styles.histXP, { color: h.correct ? Colors.success : Colors.textMuted }]}>
                {h.correct ? `+${h.xpAwarded}` : '—'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function MetricCard({ label, value, unit, color, icon }: {
  label: string; value: string; unit: string; color: string; icon: string;
}) {
  return (
    <View style={[styles.metricCard, { borderColor: color + '30' }]}>
      <View style={[styles.metricIcon, { backgroundColor: color + '18' }]}>
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <Text style={styles.metricValue}>{value}<Text style={styles.metricUnit}> {unit}</Text></Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    paddingHorizontal: Spacing.lg, paddingTop: 64, paddingBottom: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { color: Colors.textPrimary, fontSize: Typography['2xl'], fontWeight: '700', letterSpacing: -0.8 },
  headerSub: { color: Colors.textSecondary, fontSize: Typography.sm, marginTop: 2 },
  emptyState: { flex: 1, alignItems: 'center', paddingTop: 100, gap: Spacing.sm },
  emptyIcon: { fontSize: 48, opacity: 0.3 },
  emptyTitle: { color: Colors.textPrimary, fontSize: Typography.lg, fontWeight: '600' },
  emptySub: { color: Colors.textMuted, fontSize: Typography.sm },
  levelCard: {
    margin: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.lg, gap: Spacing.md,
  },
  levelTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  levelLabel: { color: Colors.textMuted, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  levelTitle: { color: Colors.textPrimary, fontSize: Typography.xl, fontWeight: '700' },
  xpBadge: { alignItems: 'flex-end' },
  xpBadgeText: { color: Colors.primary, fontSize: Typography['2xl'], fontWeight: '800', letterSpacing: -1 },
  xpBadgeLabel: { color: Colors.textMuted, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1 },
  progressTrack: { height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { color: Colors.textMuted, fontSize: Typography.xs },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  metricCard: {
    flex: 1, minWidth: '44%', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.md, gap: 4,
  },
  metricIcon: { width: 36, height: 36, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  metricValue: { color: Colors.textPrimary, fontSize: Typography.xl, fontWeight: '800', letterSpacing: -0.5 },
  metricUnit: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '400' },
  metricLabel: { color: Colors.textMuted, fontSize: Typography.xs, fontWeight: '500' },
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.lg },
  sectionLabel: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600', marginBottom: Spacing.sm },
  histRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  histDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  histContent: { flex: 1 },
  histQ: { color: Colors.textPrimary, fontSize: Typography.sm, fontWeight: '500' },
  histMeta: { color: Colors.textMuted, fontSize: Typography.xs, marginTop: 2 },
  histXP: { fontSize: Typography.sm, fontWeight: '700', width: 36, textAlign: 'right' },
});
