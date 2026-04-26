// app/index.tsx
// Splash screen — redirects to the right place based on auth + onboarding state.
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { Colors } from '../constants/theme';
import { DEMO_MODE } from '../constants/config';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    if (DEMO_MODE) {
      router.replace('/alarm-trigger?alarmId=demo&category=brainrot&difficulty=mid');
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace('/(auth)/login');
        return;
      }
      // Check if onboarding is done
      const prefs = await AsyncStorage.getItem('nochill:prefs');
      if (!prefs) {
        router.replace('/onboarding/poison-picker');
      } else {
        router.replace('/(tabs)/home');
      }
    });

    return () => unsub();
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={Colors.primary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, justifyContent: 'center', alignItems: 'center' },
});
