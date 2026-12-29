import React from 'react';
import {
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SPRING_SNAPPY, TIMING_MICRO } from '@/theme/motion';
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
  pressScale = 0.97,
  pressOpacity = 0.86,
  haptic,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = (e: GestureResponderEvent) => {
    scale.value = withTiming(pressScale, TIMING_MICRO);
    opacity.value = withTiming(pressOpacity, TIMING_MICRO);
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    scale.value = withSpring(1, SPRING_SNAPPY);
    opacity.value = withSpring(1, SPRING_SNAPPY);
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
