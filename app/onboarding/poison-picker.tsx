// app/onboarding/poison-picker.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Typography, Spacing, Radius, categoryMeta, type Category } from '../../constants/theme';
import { auth, updateUserProfile } from '../../lib/firebase';

const EXAMPLES: Record<Category, string> = {
  brainrot:   '"Identify: Skibidi toilet, gyatt rizz, Ohio NPC 🗣️🔥"',
  math:       '"What is ∫x²dx? No calculator."',
  tongue:     '"She sells seashells — what word trips most people?"',
  riddles:    '"I have no mouth but I speak. What am I?"',
  geography:  '"Name the capital of Burkina Faso. 5 seconds."',
  popculture: '"Complete: I kissed a girl and I liked it, the taste of her cherry ___"',
};

export default function PoisonPicker() {
  const router = useRouter();
  const [selected, setSelected] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  async function confirm() {
    if (!selected) return;
    setSaving(true);
    try {
      await AsyncStorage.setItem('nochill:prefs', JSON.stringify({ category: selected, difficulty: 'mid' }));
      const uid = auth.currentUser?.uid;
      if (uid) await updateUserProfile(uid, { challengeCategory: selected });
      router.replace('/(tabs)/home');
    } finally { setSaving(false); }
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroSection}>
          <View style={styles.logoMark}>
            <Text style={styles.logoText}>N</Text>
          </View>
          <Text style={styles.heading}>Choose your poison</Text>
          <Text style={styles.sub}>
            This challenge type will greet you every morning.{'\n'}Pick wisely. You cannot snooze this.
          </Text>
        </View>

        <View style={styles.grid}>
          {(Object.keys(categoryMeta) as Category[]).map(cat => {
            const meta = categoryMeta[cat];
            const active = selected === cat;
            return (
              <Pressable
                key={cat}
                style={[styles.card, active && { borderColor: meta.color, backgroundColor: meta.color + '12' }]}
                onPress={() => setSelected(cat)}
              >
                <View style={[styles.cardIconWrap, { backgroundColor: meta.color + '20' }]}>
                  <Text style={styles.cardIcon}>{meta.icon}</Text>
                </View>
                <Text style={[styles.cardLabel, active && { color: meta.color }]}>{meta.label}</Text>
                <Text style={styles.cardDesc}>{meta.desc}</Text>
                {active && (
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleText}>{EXAMPLES[cat]}</Text>
                  </View>
                )}
                {active && (
                  <View style={[styles.checkMark, { backgroundColor: meta.color }]}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Sticky footer */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.confirmBtn,
            !selected && styles.confirmDisabled,
            pressed && selected && { opacity: 0.85 },
          ]}
          onPress={confirm}
          disabled={!selected || saving}
        >
          {saving
            ? <ActivityIndicator color={Colors.textPrimary} />
            : <>
                <Text style={styles.confirmText}>Confirm choice →</Text>
                {selected && (
                  <Text style={styles.confirmSub}>{categoryMeta[selected].icon} {categoryMeta[selected].label}</Text>
                )}
              </>
          }
        </Pressable>
        <Text style={styles.footerNote}>You can change this in Settings at any time</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingBottom: 160 },
  heroSection: { padding: Spacing.lg, paddingTop: 64, paddingBottom: Spacing.xl },
  logoMark: {
    width: 52, height: 52, borderRadius: Radius.lg,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.primary, shadowOpacity: 0.5,
    shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 12,
  },
  logoText: { color: Colors.textPrimary, fontSize: Typography.xl, fontWeight: '900' },
  heading: { color: Colors.textPrimary, fontSize: Typography['2xl'], fontWeight: '700', letterSpacing: -0.8, marginBottom: 8 },
  sub: { color: Colors.textSecondary, fontSize: Typography.base, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  card: {
    width: '47%', backgroundColor: Colors.surface,
    borderRadius: Radius.xl, borderWidth: 1.5, borderColor: Colors.border,
    padding: Spacing.md, gap: 6, overflow: 'hidden',
  },
  cardIconWrap: {
    width: 44, height: 44, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  cardIcon: { fontSize: 22 },
  cardLabel: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: '700' },
  cardDesc: { color: Colors.textSecondary, fontSize: Typography.xs, lineHeight: 17 },
  exampleBox: { marginTop: 6, backgroundColor: Colors.bg, borderRadius: Radius.sm, padding: 8 },
  exampleText: { color: Colors.textMuted, fontSize: Typography.xs, fontStyle: 'italic', lineHeight: 16 },
  checkMark: {
    position: 'absolute', top: 10, right: 10,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  checkText: { color: Colors.textPrimary, fontSize: 12, fontWeight: '800' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.bg, borderTopWidth: 1, borderTopColor: Colors.border,
    padding: Spacing.lg, paddingBottom: 36, gap: Spacing.sm,
  },
  confirmBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: 16, alignItems: 'center', gap: 2,
    shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  confirmDisabled: { backgroundColor: Colors.surfaceElevated, shadowOpacity: 0 },
  confirmText: { color: Colors.textPrimary, fontWeight: '700', fontSize: Typography.base },
  confirmSub: { color: Colors.textPrimary + 'AA', fontSize: Typography.xs },
  footerNote: { color: Colors.textMuted, fontSize: Typography.xs, textAlign: 'center' },
});
