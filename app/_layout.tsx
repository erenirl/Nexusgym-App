import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';
import { useAppStore } from '@/store/useAppStore';
import { OverlayPortalProvider } from '@/components/ui/OverlayPortal';

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const rootNavState = useRootNavigationState();
  const { width } = useWindowDimensions();

  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!hasHydrated || !rootNavState?.key) return;
    const inAuthGroup = segments[0] === 'auth';
    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/auth');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [hasHydrated, isAuthenticated, segments, rootNavState?.key, router]);

  const isDesktopWeb = Platform.OS === 'web' && width > 460;

  const content = !hasHydrated ? (
    <View style={[styles.loader, { backgroundColor: colors.canvas }]}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  ) : (
    <OverlayPortalProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
          presentation: 'card',
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="auth" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="active-workout" />
        <Stack.Screen name="exercise-picker" />
        <Stack.Screen name="clock" />
        <Stack.Screen name="workout-settings" />
        <Stack.Screen
          name="workout-complete"
          options={{ presentation: 'card', animation: 'fade' }}
        />
        <Stack.Screen name="routine-editor" />
        <Stack.Screen name="routine/[id]" />
        <Stack.Screen name="exercise/[id]" />
        <Stack.Screen name="workout-detail/[id]" />
        <Stack.Screen name="profile/statistics" />
        <Stack.Screen name="profile/exercises" />
        <Stack.Screen name="profile/measures" />
        <Stack.Screen name="profile/calendar" />
        <Stack.Screen name="profile/settings" />
      </Stack>
    </OverlayPortalProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webOuter,
          { backgroundColor: isDesktopWeb ? (isDark ? '#0A0A0C' : '#E5E5EA') : colors.canvas },
        ]}
      >
        <View
          style={[
            styles.webPhoneShell,
            { backgroundColor: colors.canvas },
            isDesktopWeb && {
              maxWidth: 430,
              borderLeftWidth: 1,
              borderRightWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
              shadowColor: '#000',
              shadowOpacity: isDark ? 0.55 : 0.14,
              shadowRadius: 32,
              shadowOffset: { width: 0, height: 10 },
            },
          ]}
        >
          {content}
        </View>
      </View>
    );
  }

  return content;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  webOuter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  webPhoneShell: { flex: 1, width: '100%', height: '100%', overflow: 'hidden' },
});
