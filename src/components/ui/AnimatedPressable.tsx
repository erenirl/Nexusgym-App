import React from 'react';
import {
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { hapticLight, hapticSelection } from '@/utils/haptics';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  pressScale?: number;
  pressOpacity?: number;
  haptic?: 'light' | 'selection';
}

export function AnimatedPressable({
  children,
  style,
  pressScale = 1,
  pressOpacity = 0.65,
  haptic,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() =>
    pressScale === 1
      ? { opacity: opacity.value }
      : { opacity: opacity.value, transform: [{ scale: scale.value }] }
  );

  const handlePressIn = (e: GestureResponderEvent) => {
    opacity.value = withTiming(pressOpacity, { duration: 50, easing: Easing.out(Easing.quad) });
    if (pressScale !== 1) {
      scale.value = withTiming(pressScale, { duration: 50, easing: Easing.out(Easing.quad) });
    }
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    opacity.value = withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) });
    if (pressScale !== 1) {
      scale.value = withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) });
    }
    onPressOut?.(e);
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (haptic === 'light') hapticLight();
    else if (haptic === 'selection') hapticSelection();
    onPress?.(e);
  };

  return (
    <ReanimatedPressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[style, animatedStyle]}
      {...rest}
    >
      {children}
    </ReanimatedPressable>
  );
}
