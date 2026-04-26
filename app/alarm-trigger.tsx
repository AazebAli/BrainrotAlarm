// app/alarm-trigger.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, BackHandler, Animated } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, Radius, categoryMeta } from '../constants/theme';
import { MAX_FAILS_BEFORE_HARDER } from '../constants/config';
import { volumeEscalator } from '../lib/volumeEscalator';
import { getChallengeForAlarm } from '../lib/challengeCache';
import { generateChallenge, type Challenge } from '../lib/aiChallenge';
import { calculateXP } from '../lib/scoreTracker';
import { updateUserProfile, logChallengeResult, auth } from '../lib/firebase';
import type { Category, Difficulty } from '../constants/theme';

type Phase = 'loading' | 'challenge' | 'success' | 'escalating';

function getCategoryMeta(cat: string) {
  return categoryMeta[cat as Category] ?? categoryMeta['brainrot'];
}

export default function AlarmTriggerScreen() {
  useKeepAwake();
  const router = useRouter();
  const params = useLocalSearchParams<{ alarmId: string; category: string; difficulty: string }>();

  const [phase, setPhase] = useState<Phase>('loading');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [failCount, setFailCount] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [roastText, setRoastText] = useState('');
  const startTimeRef = useRef(Date.now());
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Pulse animation while loading
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    let mounted = true;
    (async () => {
      try { await volumeEscalator.start(); } catch {}
      try {
        const c = await getChallengeForAlarm(
          params.alarmId, params.category as Category ?? 'brainrot', params.difficulty as Difficulty ?? 'mid',
        );
        if (mounted) { setChallenge(c); setPhase('challenge'); startTimeRef.current = Date.now(); }
      } catch {
        try {
          const c = await generateChallenge(params.category as Category ?? 'brainrot', params.difficulty as Difficulty ?? 'mid');
          if (mounted) { setChallenge(c); setPhase('challenge'); startTimeRef.current = Date.now(); }
        } catch { console.error('Challenge load failed'); }
      }
    })();
    return () => { mounted = false; };
  }, []);

  const shuffle = useCallback((arr: string[]) => [...arr].sort(() => Math.random() - 0.5), []);
  const options = challenge ? shuffle([challenge.correctAnswer, ...challenge.wrongAnswers]) : null;

  const handleSelect = useCallback(async (answer: string) => {
    if (!challenge || selected) return;
    setSelected(answer);

    if (answer === challenge.correctAnswer) {
      await volumeEscalator.stop();
      const solveTimeMs = Date.now() - startTimeRef.current;
      const xp = calculateXP({ difficulty: params.difficulty as Difficulty ?? 'mid', failCount, solveTimeMs });
      const uid = auth.currentUser?.uid;
      if (uid) {
        await updateUserProfile(uid, { totalXP: xp });
        await logChallengeResult(uid, {
          alarmId: params.alarmId, category: params.category ?? 'brainrot',
          difficulty: params.difficulty ?? 'mid', question: challenge.question,
          correct: true, failCount, solveTimeMs, xpAwarded: xp,
        });
      }
      setPhase('success');
      setTimeout(() => router.replace('/(tabs)/home'), 2500);
    } else {
      shakeAnimation();
      const { failCount: newFails } = await volumeEscalator.escalate();
      setFailCount(newFails);
      setRoastText(challenge.roastLine);
      setSelected(null);
      if (newFails >= 2) setShowHint(true);
      if (newFails >= MAX_FAILS_BEFORE_HARDER) {
        setPhase('escalating');
        setTimeout(async () => {
          try {
            const harder = await generateChallenge(params.category as Category ?? 'brainrot', 'unhinged');
            setChallenge(harder); setFailCount(0); setRoastText('');
            setShowHint(false); setSelected(null);
            startTimeRef.current = Date.now(); setPhase('challenge');
          } catch { setPhase('challenge'); }
        }, 1800);
      }
    }
  }, [challenge, selected, failCount, params]);

  function shakeAnimation() {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }

  const cat = getCategoryMeta(params.category ?? 'brainrot');
  const volume = volumeEscalator.getState().volume;

  // ── Loading ────────────────────────────────────────────────────────────────
  if (phase === 'loading' || !challenge || !options) {
    return (
      <View style={styles.centeredContainer}>
        <Animated.View style={[styles.loadingRing, { transform: [{ scale: pulseAnim }] }]}>
          <Text style={styles.loadingRingText}>⏰</Text>
        </Animated.View>
        <Text style={styles.loadingTitle}>Preparing your challenge…</Text>
        <Text style={styles.loadingMeta}>You cannot escape this.</Text>
      </View>
    );
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (phase === 'success') {
    return (
      <View style={styles.centeredContainer}>
        <View style={styles.successRing}>
          <Text style={{ fontSize: 56 }}>🎉</Text>
        </View>
        <Text style={styles.successTitle}>Correct!</Text>
        <Text style={styles.successSub}>{challenge.successLine}</Text>
        <View style={styles.xpChip}>
          <Text style={styles.xpChipText}>+{calculateXP({ difficulty: params.difficulty as Difficulty ?? 'mid', failCount, solveTimeMs: 0 })} XP earned</Text>
        </View>
      </View>
    );
  }

  // ── Escalating ─────────────────────────────────────────────────────────────
  if (phase === 'escalating') {
    return (
      <View style={styles.centeredContainer}>
        <Text style={{ fontSize: 64 }}>💀</Text>
        <Text style={[styles.successTitle, { color: Colors.danger }]}>ESCALATING</Text>
        <Text style={styles.loadingMeta}>Upgrading to UNHINGED difficulty</Text>
      </View>
    );
  }

  // ── Challenge ──────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={[styles.catBadge, { backgroundColor: cat.color + '20' }]}>
          <Text style={styles.catBadgeIcon}>{cat.icon}</Text>
          <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.label}</Text>
        </View>

        {failCount > 0 && (
          <View style={styles.volumeChip}>
            <View style={[styles.volumeDot, { backgroundColor: Colors.danger }]} />
            <Text style={styles.volumeText}>{Math.round(volume * 100)}% vol</Text>
          </View>
        )}
      </View>

      {/* Fail indicators */}
      {failCount > 0 && (
        <View style={styles.failRow}>
          {Array.from({ length: MAX_FAILS_BEFORE_HARDER }).map((_, i) => (
            <View
              key={i}
              style={[styles.failDot, i < failCount && { backgroundColor: Colors.danger }]}
            />
          ))}
          <Text style={styles.failLabel}>{failCount} wrong · {MAX_FAILS_BEFORE_HARDER - failCount} left</Text>
        </View>
      )}

      {/* Roast */}
      {roastText !== '' && (
        <Animated.View style={[styles.roastCard, { transform: [{ translateX: shakeAnim }] }]}>
          <Text style={styles.roastText}>💀 {roastText}</Text>
        </Animated.View>
      )}

      {/* Question */}
      <Animated.View style={[styles.questionArea, { transform: [{ translateX: shakeAnim }] }]}>
        <Text style={styles.questionText}>{challenge.question}</Text>
        {showHint && (
          <View style={styles.hintChip}>
            <Text style={styles.hintText}>💡 {challenge.hint}</Text>
          </View>
        )}
      </Animated.View>

      {/* Options */}
      <View style={styles.optionsGrid}>
        {options.map((opt, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [
              styles.optionBtn,
              pressed && styles.optionBtnActive,
            ]}
            onPress={() => handleSelect(opt)}
          >
            <Text style={styles.optionText}>{opt}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: Colors.bg,
    paddingTop: 60, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl,
  },
  centeredContainer: {
    flex: 1, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg,
  },
  loadingRing: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: Colors.primaryGlow,
    borderWidth: 2, borderColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  loadingRingText: { fontSize: 44 },
  loadingTitle: { color: Colors.textPrimary, fontSize: Typography.xl, fontWeight: '700', textAlign: 'center' },
  loadingMeta: { color: Colors.textMuted, fontSize: Typography.sm, textAlign: 'center' },
  successRing: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: Colors.successGlow,
    borderWidth: 2, borderColor: Colors.success,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md,
  },
  successTitle: { color: Colors.success, fontSize: Typography['2xl'], fontWeight: '800', letterSpacing: -0.5 },
  successSub: { color: Colors.textSecondary, fontSize: Typography.base, textAlign: 'center' },
  xpChip: {
    backgroundColor: Colors.primaryGlow, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 6, marginTop: Spacing.sm,
  },
  xpChipText: { color: Colors.primary, fontSize: Typography.sm, fontWeight: '700' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.base },
  catBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full },
  catBadgeIcon: { fontSize: 14 },
  catBadgeText: { fontSize: Typography.sm, fontWeight: '600' },
  volumeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.dangerGlow, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full },
  volumeDot: { width: 6, height: 6, borderRadius: 3 },
  volumeText: { color: Colors.danger, fontSize: Typography.xs, fontWeight: '700' },
  failRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  failDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.border },
  failLabel: { color: Colors.textMuted, fontSize: Typography.xs },
  roastCard: {
    backgroundColor: Colors.dangerGlow, borderRadius: Radius.md,
    padding: Spacing.md, marginBottom: Spacing.md,
    borderLeftWidth: 3, borderLeftColor: Colors.danger,
  },
  roastText: { color: Colors.danger, fontSize: Typography.sm, fontWeight: '500' },
  questionArea: { flex: 1, justifyContent: 'center', marginBottom: Spacing.md },
  questionText: {
    color: Colors.textPrimary, fontSize: Typography.xl,
    fontWeight: '700', lineHeight: 36, letterSpacing: -0.3,
  },
  hintChip: {
    alignSelf: 'flex-start', marginTop: Spacing.md,
    backgroundColor: Colors.accentGlow, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  hintText: { color: Colors.accent, fontSize: Typography.sm, fontWeight: '500' },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  optionBtn: {
    width: '48%', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.border,
    minHeight: 72, justifyContent: 'center', alignItems: 'center',
  },
  optionBtnActive: {
    backgroundColor: Colors.primaryGlow, borderColor: Colors.primary,
  },
  optionText: {
    color: Colors.textPrimary, fontSize: Typography.base,
    fontWeight: '500', textAlign: 'center', lineHeight: 22,
  },
});
