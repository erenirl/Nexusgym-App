import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { TYPOGRAPHY } from '@/theme/tokens';
import { hapticSelection } from '@/utils/haptics';

interface BarItem {
  label: string;
  value: number;
  displayValue: string;
}

interface WeeklyBarChartProps {
  bars: BarItem[];
  unitSuffix?: string;
  height?: number;
}

export function WeeklyBarChart({ bars, unitSuffix = '', height = 180 }: WeeklyBarChartProps) {
  const { colors } = useTheme();
  const { t, fmt } = useTranslation();
  const [width, setWidth] = useState(320);
  const [selectedIdx, setSelectedIdx] = useState<number>(bars.length - 1);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 40) setWidth(w);
  };

  const padLeft = 40;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 24;
  const chartW = Math.max(40, width - padLeft - padRight);
  const chartH = Math.max(40, height - padTop - padBottom);
  const maxVal = Math.max(1, ...bars.map((b) => b.value)) * 1.15;

  const slotW = chartW / Math.max(1, bars.length);
  const barW = Math.max(8, Math.min(20, slotW * 0.62));

  const yTicks = [0, 0.5, 1].map((t) => ({
    y: padTop + chartH - t * chartH,
    label: `${Math.round(maxVal * t)}${unitSuffix}`,
  }));

  const selected = bars[Math.min(selectedIdx, bars.length - 1)];

  return (
    <View onLayout={handleLayout} style={styles.wrap}>
      {selected && (
        <View style={styles.selectedRow}>
          <Text style={[styles.selectedValue, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {selected.displayValue}
          </Text>
          <Text style={[styles.selectedLabel, { color: colors.textSecondary }]}>
            {fmt(t.profile.weekOf, { label: selected.label })}
          </Text>
        </View>
      )}

      <View style={{ height, position: 'relative' }}>
        <Svg width={width} height={height} pointerEvents="none">
          {yTicks.map((t, i) => (
            <React.Fragment key={i}>
              <Line
                x1={padLeft}
                y1={t.y}
                x2={padLeft + chartW}
                y2={t.y}
                stroke={colors.border}
                strokeWidth={1}
              />
              <SvgText
                x={padLeft - 6}
                y={t.y + 4}
                fontSize={10}
                fill={colors.textTertiary}
                textAnchor="end"
              >
                {t.label}
              </SvgText>
            </React.Fragment>
          ))}

          {bars.map((bar, i) => {
            const h = Math.max(bar.value > 0 ? 4 : 1, (bar.value / maxVal) * chartH);
            const x = padLeft + i * slotW + (slotW - barW) / 2;
            const y = padTop + chartH - h;
            const isSelected = i === selectedIdx;
            return (
              <React.Fragment key={bar.label + i}>
                <Rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={4}
                  fill={colors.accent}
                  fillOpacity={bar.value === 0 ? 0.16 : isSelected ? 1 : 0.72}
                />
                {i % 2 === 0 && (
                  <SvgText
                    x={x + barW / 2}
                    y={height - 6}
                    fontSize={9}
                    fill={colors.textTertiary}
                    textAnchor="middle"
                  >
                    {bar.label}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
        </Svg>

        {/* Cross-platform Pressable hit overlay (fixes WebShape.js:74) */}
        <View style={StyleSheet.absoluteFill}>
          {bars.map((bar, i) => (
            <Pressable
              key={bar.label + '_hit_' + i}
              accessibilityLabel={`Week of ${bar.label}: ${bar.displayValue}`}
              onPress={() => {
                hapticSelection();
                setSelectedIdx(i);
              }}
              style={{
                position: 'absolute',
                left: padLeft + i * slotW,
                top: padTop,
                width: slotW,
                height: chartH,
              }}
            />
          ))}
        </View>
      </View>

      <View style={styles.hintRow}>
        <Pressable onPress={() => setSelectedIdx(bars.length - 1)}>
          <Text style={[styles.hintText, { color: colors.textTertiary }]}>
            {t.profile.tapBarHint}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 4,
  },
  selectedValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  selectedLabel: {
    fontSize: 12,
  },
  hintRow: {
    alignItems: 'flex-end',
    marginTop: 2,
  },
  hintText: {
    fontSize: 11,
  },
});
