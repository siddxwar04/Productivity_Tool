import React, { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { ThemeProvider } from './src/theme/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { FocusLockProvider } from './src/components/FocusLockProvider';
import { hideLaunchScreen } from './src/services/launchScreen';
import { useProfileLoadStore } from './src/stores/profileLoadStore';
import { useUserProfileStore } from './src/stores/userProfileStore';

void SplashScreen.preventAutoHideAsync();

const FONT_WAIT_MS = 3000;

function AppContent() {
  return (
    <FocusLockProvider>
      <AppNavigator />
    </FocusLockProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    // Loaded up front so icons are there on the first screen instead of popping in.
    ...Ionicons.font,
    BricolageGrotesque_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  const profileSettled = useUserProfileStore((s) => s.hydrated);
  const profileFailed = useProfileLoadStore((s) => s.failed);
  // If the fonts can't load, or are slow to arrive, open with system fonts instead of holding the logo.
  // On web they swap in by themselves once they finish loading.
  const [waitedForFonts, setWaitedForFonts] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWaitedForFonts(true), FONT_WAIT_MS);
    return () => clearTimeout(id);
  }, []);
  const fontsSettled = fontsLoaded || fontError !== null || waitedForFonts;

  useEffect(() => {
    if (fontsSettled && (profileSettled || profileFailed)) hideLaunchScreen();
  }, [fontsSettled, profileSettled, profileFailed]);

  if (!fontsSettled) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ErrorBoundary>
            <AppContent />
          </ErrorBoundary>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
