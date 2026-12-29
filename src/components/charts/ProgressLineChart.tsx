import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { SeriesPoint } from '@/utils/calculations';
import { TYPOGRAPHY } from '@/theme/tokens';

interface ProgressLineChartProps {
  points: SeriesPoint[];
  height?: number;
  unitSuffix?: string;
  showArea?: boolean;
  onSelectPoint?: (point: SeriesPoint, index: number) => void;
}

export function ProgressLineChart({
  points,
  height = 190,
  unitSuffix = '',
  showArea = true,
  onSelectPoint,
}: ProgressLineChartProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [width, setWidth] = useState(320);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 40) setWidth(w);
  };

  if (points.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          {t.profile.emptyChart}
        </Text>
      </View>
    );
  }

  const padLeft = 44;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const chartW = Math.max(40, width - padLeft - padRight);
  const chartH = Math.max(40, height - padTop - padBottom);

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(rawMax - rawMin, rawMax * 0.15 || 4);
  const minY = Math.max(0, rawMin - span * 0.2);
  const maxY = rawMax + span * 0.15;
  const rangeY = Math.max(1, maxY - minY);

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? padLeft + chartW / 2
        : padLeft + (i / (points.length - 1)) * chartW;
    const y = padTop + chartH - ((p.value - minY) / rangeY) * chartH;
    return { x, y, point: p, index: i };
  });

  const lineD = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = minY + rangeY * t;
    const y = padTop + chartH - t * chartH;
    return { y, label: `${Math.round(val * 10) / 10}${unitSuffix}` };
  });

  const xLabelIndices =
    points.length <= 4
      ? points.map((_, i) => i)
      : [
          0,
          Math.floor((points.length - 1) / 3),
          Math.floor(((points.length - 1) * 2) / 3),
          points.length - 1,
        ];

  const activeIdx =
    selectedIdx !== null && selectedIdx < points.length ? selectedIdx : points.length - 1;
  const activePoint = points[activeIdx];
  const slotW = chartW / Math.max(1, coords.length);

  return (
    <View onLayout={handleLayout} style={[styles.wrap, { height }]}>
      <Svg width={width} height={height} pointerEvents="none">
        <Defs>
          <LinearGradient id="nexusAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.22" />
            <Stop offset="100%" stopColor={colors.accent} stopOpacity="0.01" />
          </LinearGradient>
        </Defs>

        {yTicks.map((tick, i) => (
          <React.Fragment key={i}>
            <Line
              x1={padLeft}
              y1={tick.y}
              x2={padLeft + chartW}
              y2={tick.y}
              stroke={colors.border}
              strokeWidth={1}
            />
            <SvgText
              x={padLeft - 6}
              y={tick.y + 4}
              fontSize={10}
              fill={colors.textTertiary}
              textAnchor="end"
            >
              {tick.label}
            </SvgText>
          </React.Fragment>
        ))}

        {showArea && coords.length > 1 && <Path d={areaD} fill="url(#nexusAreaGrad)" />}
        {coords.length > 1 && (
          <Path
            d={lineD}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {coords.length > 0 && (
          <Line
            x1={coords[activeIdx].x}
            y1={padTop}
            x2={coords[activeIdx].x}
            y2={padTop + chartH}
            stroke={colors.accent}
            strokeWidth={1}
            strokeOpacity={0.35}
            strokeDasharray="3,3"
          />
        )}

        {coords.map((c) => {
          const isSelected = c.index === activeIdx;
          return (
            <React.Fragment key={c.index}>
              {isSelected && (
                <Circle
                  cx={c.x}
                  cy={c.y}
                  r={10}
                  fill={colors.accent}
                  fillOpacity={0.16}
                />
              )}
              <Circle
                cx={c.x}
                cy={c.y}
                r={isSelected ? 5.5 : 3.5}
                fill={isSelected ? colors.card : colors.accent}
                stroke={colors.accent}
                strokeWidth={isSelected ? 2.5 : 1}
              />
            </React.Fragment>
          );
        })}

        {xLabelIndices.map((idx) => (
          <SvgText
            key={idx}
            x={coords[idx].x}
            y={height - 6}
            fontSize={10}
            fill={colors.textTertiary}
            textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
          >
            {points[idx].xLabel}
          </SvgText>
        ))}
      </Svg>

      {/* Cross-platform Pressable overlay replacing SVG onPress (fixes WebShape.js:74) */}
      <View style={StyleSheet.absoluteFill}>
        {coords.map((c) => {
          const hitW = Math.max(22, slotW);
          return (
            <Pressable
              key={c.index}
              accessibilityLabel={`${c.point.xLabel}: ${c.point.detailLabel}`}
              onPress={() => {
                setSelectedIdx(c.index);
                onSelectPoint?.(c.point, c.index);
              }}
              style={{
                position: 'absolute',
                left: Math.max(0, c.x - hitW / 2),
                top: padTop,
                width: hitW,
                height: chartH,
              }}
            />
          );
        })}
      </View>

      {selectedIdx !== null && activePoint && (
        <View
          pointerEvents="none"
          style={[
            styles.tooltip,
            { backgroundColor: colors.tertiarySurface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.tooltipText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {activePoint.detailLabel}
          </Text>
          <Text style={[styles.tooltipDate, { color: colors.textSecondary }]}>
            {activePoint.xLabel}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    position: 'relative',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  tooltip: {
    position: 'absolute',
    top: 4,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tooltipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tooltipDate: {
    fontSize: 11,
  },
});
