// lib/volumeEscalator.ts
// Controls alarm audio: starts it, escalates volume on wrong answers,
// and overrides silent mode on both iOS and Android.
import { Audio, type AVPlaybackSource } from 'expo-av';
import { Vibration, Platform } from 'react-native';
import { VOLUME_START, VOLUME_STEP, VOLUME_MAX } from '../constants/config';

interface EscalatorState {
  volume: number;
  failCount: number;
  sound: Audio.Sound | null;
}

const state: EscalatorState = {
  volume: VOLUME_START,
  failCount: 0,
  sound: null,
};

export const volumeEscalator = {
  async start(source?: AVPlaybackSource): Promise<void> {
    try {
      // Override silent mode — critical for the feature to work
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,       // iOS: bypass silent switch
        staysActiveInBackground: true,
        allowsRecordingIOS: false,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });

      if (source) {
        const { sound } = await Audio.Sound.createAsync(source, {
          shouldPlay: true,
          isLooping: true,
          volume: VOLUME_START,
        });
        state.sound = sound;
      }

      state.volume = VOLUME_START;
      state.failCount = 0;

      // Start vibration pattern immediately
      if (Platform.OS === 'android') {
        Vibration.vibrate([0, 500, 500, 500], true);
      }
    } catch (e) {
      console.warn('volumeEscalator.start failed', e);
    }
  },

  async escalate(): Promise<{ volume: number; failCount: number }> {
    state.failCount += 1;
    state.volume = Math.min(state.volume + VOLUME_STEP, VOLUME_MAX);

    try {
      await state.sound?.setVolumeAsync(state.volume);
    } catch {}

    // Intensify vibration on each fail
    Vibration.vibrate(300);

    return { volume: state.volume, failCount: state.failCount };
  },

  async stop(): Promise<void> {
    try {
      Vibration.cancel();
      await state.sound?.stopAsync();
      await state.sound?.unloadAsync();
      state.sound = null;
      state.failCount = 0;
      state.volume = VOLUME_START;
    } catch (e) {
      console.warn('volumeEscalator.stop failed', e);
    }
  },

  getState(): { volume: number; failCount: number } {
    return { volume: state.volume, failCount: state.failCount };
  },
};
