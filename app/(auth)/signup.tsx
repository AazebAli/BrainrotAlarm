// app/(auth)/signup.tsx
import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable,
  StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, createUserDoc } from '../../lib/firebase';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';

export default function Signup() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  async function handleSignup() {
    if (!email || !password || !username) {
      Alert.alert('Fill in all fields'); return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await createUserDoc(cred.user.uid, username.trim());
      router.replace('/onboarding/poison-picker');
    } catch (e: any) {
      Alert.alert('Sign up failed', e.message);
    } finally {
      setLoading(false);
    }
  }

  const field = (
    key: string, label: string, value: string,
    onChange: (v: string) => void,
    opts: { secure?: boolean; keyboard?: any; placeholder?: string } = {}
  ) => (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, focused === key && styles.inputFocused]}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(key)}
        onBlur={() => setFocused(null)}
        secureTextEntry={opts.secure}
        keyboardType={opts.keyboard}
        autoCapitalize="none"
        placeholder={opts.placeholder ?? ''}
        placeholderTextColor={Colors.textMuted}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoMark}>
          <Text style={styles.logoText}>N</Text>
        </View>

        <Text style={styles.heading}>Create account</Text>
        <Text style={styles.sub}>Join NoChill. Never sleep through class again.</Text>

        <View style={styles.form}>
          {field('username', 'Username', username, setUsername, { placeholder: 'your_username' })}
          {field('email', 'University email', email, setEmail, { keyboard: 'email-address', placeholder: 'you@university.edu' })}
          {field('password', 'Password', password, setPassword, { secure: true, placeholder: '8+ characters' })}

          <Pressable
            style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={Colors.textPrimary} />
              : <Text style={styles.btnText}>Create account →</Text>
            }
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.footerLink}>Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  container: {
    flexGrow: 1, justifyContent: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing['2xl'],
  },
  logoMark: {
    width: 52, height: 52, borderRadius: Radius.lg,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.primary, shadowOpacity: 0.5, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 12,
  },
  logoText: { color: Colors.textPrimary, fontSize: Typography.xl, fontWeight: '900' },
  heading: { color: Colors.textPrimary, fontSize: Typography['2xl'], fontWeight: '700', letterSpacing: -0.8, marginBottom: 6 },
  sub: { color: Colors.textSecondary, fontSize: Typography.base, marginBottom: Spacing.xl },
  form: { gap: Spacing.md },
  fieldGroup: { gap: 6 },
  fieldLabel: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '500', letterSpacing: 0.2 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.md, color: Colors.textPrimary,
    fontSize: Typography.base, paddingHorizontal: Spacing.base, paddingVertical: 14,
  },
  inputFocused: { borderColor: Colors.borderFocus },
  btn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: 15, alignItems: 'center', marginTop: Spacing.sm,
    shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  btnPressed: { backgroundColor: Colors.primaryHover },
  btnText: { color: Colors.textPrimary, fontWeight: '700', fontSize: Typography.base, letterSpacing: 0.2 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.xl },
  footerText: { color: Colors.textSecondary, fontSize: Typography.sm },
  footerLink: { color: Colors.primary, fontSize: Typography.sm, fontWeight: '600' },
});
