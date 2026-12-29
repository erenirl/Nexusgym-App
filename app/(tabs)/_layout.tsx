import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Dumbbell, Home, QrCode, User } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { ActiveWorkoutBar } from '@/components/workout/ActiveWorkoutBar';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ICONS: Record<string, typeof Home> = {
  index: Home,
  workout: Dumbbell,
  access: QrCode,
  profile: User,
};

function FloatingTabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const labels: Record<string, string> = {
    index: t.tabs.home,
    workout: t.tabs.workout,
    access: t.tabs.pass,
    profile: t.tabs.profile,
  };

  return (
    <View style={styles.dock}>
      <ActiveWorkoutBar />
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: colors.tabBarBg,
            borderTopColor: colors.border,
            paddingBottom: Math.max(8, insets.bottom),
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const IconComp = TAB_ICONS[route.name] ?? Home;
          const label = labels[route.name] ?? route.name;
          const isFocused = state.index === index;
          const color = isFocused ? colors.accent : colors.textTertiary;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              style={styles.tabItem}
            >
              <IconComp size={22} color={color} strokeWidth={isFocused ? 2.4 : 1.9} />
              <Text style={[styles.tabLabel, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout' }} />
      <Tabs.Screen name="access" options={{ title: 'Pass' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'relative' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    minHeight: 60,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 11, fontWeight: '600' },
});
