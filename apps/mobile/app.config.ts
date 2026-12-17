import type { ExpoConfig } from 'expo/config';

/**
 * Expo app configuration. Android only - iOS is intentionally not configured.
 *
 * The API base URL is read from EXPO_PUBLIC_API_BASE_URL and surfaced through
 * `extra`, so screens can read it via expo-constants without touching process.env
 * directly.
 */
const config: ExpoConfig = {
  name: 'Charity Connect',
  slug: 'charity-connect',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'charityconnect',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  android: {
    package: 'et.edu.hu.charityconnect',
    adaptiveIcon: {
      backgroundColor: '#ffffff',
    },
  },
  plugins: ['expo-router'],
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
  },
};

export default config;
