import React, { useEffect, useMemo } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { formatNumberSpaced } from '@/utils/formatters';

export interface RollingNumberProps {
  value: number;
  suffix?: string;
  formatSpaced?: boolean;
  style?: StyleProp<TextStyle>;
  lineHeight?: number;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const ROLL_TIMING = {
  duration: 280,
  easing: Easing.out(Easing.cubic),
} as const;

interface RollingDigitProps {
  digit: number;
  lineHeight: number;
  style?: StyleProp<TextStyle>;
}

const RollingDigit = React.memo(function RollingDigit({
  digit,
  lineHeight,
  style,
}: RollingDigitProps) {
  const translateY = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    translateY.value = withTiming(-digit * lineHeight, ROLL_TIMING);
  }, [digit, lineHeight, translateY]);

  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      <Animated.View style={stripStyle}>
        {DIGITS.map((d) => (
          <View
            key={d}
            style={{
              height: lineHeight,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text
              style={[style, styles.digitText, { lineHeight }]}
              allowFontScaling={false}
            >
              {d}
            </Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
});

interface Token {
  key: string;
  isDigit: boolean;
  char: string;
  digit: number;
}

export const RollingNumber = React.memo(function RollingNumber({
  value,
  suffix = '',
  formatSpaced = false,
  style,
  lineHeight,
}: RollingNumberProps) {
  const flatStyle = useMemo(() => StyleSheet.flatten(style) ?? {}, [style]);
  const effectiveLineHeight =
    lineHeight ??
    flatStyle.lineHeight ??
    Math.round((flatStyle.fontSize ?? 15) * 1.33) ??
    20;

  const tokens = useMemo<Token[]>(() => {
    const safeVal = Number.isFinite(value) ? Math.round(value) : 0;
    const numStr = formatSpaced ? formatNumberSpaced(safeVal) : String(safeVal);
    const result: Token[] = [];
    let digitsToRight = 0;

    for (let i = numStr.length - 1; i >= 0; i--) {
      const ch = numStr[i];
      if (ch >= '0' && ch <= '9') {
        result.push({
          key: `digit-${digitsToRight}`,
          isDigit: true,
          char: ch,
          digit: ch.charCodeAt(0) - 48,
        });
        digitsToRight += 1;
      } else {
        result.push({
          key: `sep-${digitsToRight}-${ch}`,
          isDigit: false,
          char: ch,
          digit: 0,
        });
      }
    }

    result.reverse();
    return result;
  }, [value, formatSpaced]);

  return (
    <View style={[styles.row, { height: effectiveLineHeight }]}>
      {tokens.map((tok) =>
        tok.isDigit ? (
          <RollingDigit
            key={tok.key}
            digit={tok.digit}
            lineHeight={effectiveLineHeight}
            style={style}
          />
        ) : (
          <View
            key={tok.key}
            style={{ height: effectiveLineHeight, justifyContent: 'center' }}
          >
            <Text
              style={[
                style,
                styles.digitText,
                { lineHeight: effectiveLineHeight },
              ]}
              allowFontScaling={false}
            >
              {tok.char}
            </Text>
          </View>
        )
      )}
      {suffix ? (
        <View style={{ height: effectiveLineHeight, justifyContent: 'center' }}>
          <Text
            style={[
              style,
              styles.digitText,
              { lineHeight: effectiveLineHeight },
            ]}
            allowFontScaling={false}
          >
            {suffix}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  digitText: {
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
});
