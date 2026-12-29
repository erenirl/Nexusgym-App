import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRootNavigationState, useRouter, useSegments } from 'expo-router';
import JsStack, {
  StackCardInterpolationProps,
  TransitionPresets,
} from 'expo-router/js-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';
import { useAppStore } from '@/store/useAppStore';
import { OverlayPortalProvider } from '@/components/ui/OverlayPortal';

const fadeCardStyleInterpolator = ({ current }: StackCardInterpolationProps) => ({
  cardStyle: {
    opacity: current.progress,
  },
});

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
      <JsStack
        detachInactiveScreens={false}
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: colors.canvas },
          gestureEnabled: true,
          ...TransitionPresets.SlideFromRightIOS,
        }}
      >
        <JsStack.Screen
          name="auth"
          options={{
            cardStyleInterpolator: fadeCardStyleInterpolator,
            gestureEnabled: false,
          }}
        />
        <JsStack.Screen
          name="(tabs)"
          options={{
            cardStyleInterpolator: fadeCardStyleInterpolator,
            gestureEnabled: false,
          }}
        />
        <JsStack.Screen name="active-workout" />
        <JsStack.Screen name="exercise-picker" />
        <JsStack.Screen name="clock" />
        <JsStack.Screen name="workout-settings" />
        <JsStack.Screen
          name="workout-complete"
          options={{
            cardStyleInterpolator: fadeCardStyleInterpolator,
            gestureEnabled: false,
          }}
        />
        <JsStack.Screen name="routine-editor" />
        <JsStack.Screen name="routine/[id]" />
        <JsStack.Screen name="exercise/[id]" />
        <JsStack.Screen name="workout-detail/[id]" />
        <JsStack.Screen name="profile/statistics" />
        <JsStack.Screen name="profile/exercises" />
        <JsStack.Screen name="profile/measures" />
        <JsStack.Screen name="profile/calendar" />
        <JsStack.Screen name="profile/settings" />
      </JsStack>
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
