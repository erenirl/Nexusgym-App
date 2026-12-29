import React, { useEffect, useState } from 'react';
import { Text, TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { TYPOGRAPHY } from '@/theme/tokens';
import { formatTimerClock } from '@/utils/formatters';

interface WorkoutElapsedTextProps {
  startedAt: string;
  style?: TextStyle;
}

/**
 * Leaf timer component isolating the 1-second interval so the active workout
 * exercise list does not re-render every second.
 */
export const WorkoutElapsedText = React.memo(function WorkoutElapsedText({
  startedAt,
  style,
}: WorkoutElapsedTextProps) {
  const { colors } = useTheme();
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000))
  );

  useEffect(() => {
    const tick = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  return (
    <Text style={[TYPOGRAPHY.tabularNums, { color: colors.accent }, style]}>
      {formatTimerClock(elapsed)}
    </Text>
  );
});
