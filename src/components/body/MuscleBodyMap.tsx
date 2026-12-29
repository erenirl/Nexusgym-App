import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Body, { ExtendedBodyPart, Slug } from 'react-native-body-highlighter';
import { Path } from 'react-native-svg';
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack';
import { SvgMaleWrapper } from 'react-native-body-highlighter/dist/components/SvgMaleWrapper';
import { MuscleGroup, MuscleRecoveryInfo } from '@/types';
import { useTheme } from '@/theme/ThemeContext';

export interface MuscleBodyMapProps {
  mode: 'target' | 'recovery';
  size?: 'mini' | 'card' | 'hero';
  primaryMuscles?: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  recoveryMap?: Record<MuscleGroup, MuscleRecoveryInfo>;
  selectedMuscle?: MuscleGroup | null;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
  targetColor?: 'accent' | 'coral';
  overrideSurface?: 'light' | 'dark';
}

const MUSCLE_TO_SLUGS: Record<MuscleGroup, Slug[]> = {
  chest: ['chest'],
  lats: ['upper-back'],
  traps: ['trapezius'],
  shoulders: ['deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  forearms: ['forearm'],
  abs: ['abs', 'obliques'],
  quads: ['quadriceps'],
  glutes: ['gluteal'],
  hamstrings: ['hamstring'],
  calves: ['calves'],
};

const SLUG_TO_MUSCLE: Partial<Record<Slug, MuscleGroup>> = {
  chest: 'chest',
  'upper-back': 'lats',
  'lower-back': 'lats',
  trapezius: 'traps',
  deltoids: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearm: 'forearms',
  abs: 'abs',
  obliques: 'abs',
  quadriceps: 'quads',
  gluteal: 'glutes',
  hamstring: 'hamstrings',
  calves: 'calves',
};

const SIZE_CONFIG = {
  mini: { scale: 0.145, gap: 3 },
  card: { scale: 0.39, gap: 8 },
  hero: { scale: 0.68, gap: 14 },
};

/**
 * Pure presentational anatomical SVG renderer for Web (ZERO onPress handlers on SVG Path
 * so WebShape.js:74 never logs responder prop warnings).
 */
function StaticBodyWeb({
  side,
  scale,
  data,
  colors,
  defaultFill,
  border,
  selectedSlugs,
  selectedStroke,
}: {
  side: 'front' | 'back';
  scale: number;
  data: ExtendedBodyPart[];
  colors: readonly string[];
  defaultFill: string;
  border: string;
  selectedSlugs: Set<Slug>;
  selectedStroke: string;
}) {
  const source = side === 'front' ? bodyFront : bodyBack;
  const userMap = new Map<Slug, ExtendedBodyPart>();
  data.forEach((p) => {
    if (p.slug) userMap.set(p.slug, p);
  });

  return (
    <View pointerEvents="none">
      <SvgMaleWrapper side={side} scale={scale} border={border}>
        {source.map((part) => {
          const slug = part.slug as Slug | undefined;
          const userPart = slug ? userMap.get(slug) : undefined;
          const fill =
            userPart?.styles?.fill ??
            userPart?.color ??
            (userPart?.intensity && userPart.intensity > 0
              ? colors[userPart.intensity - 1]
              : defaultFill);
          const isSelected = slug ? selectedSlugs.has(slug) : false;
          const stroke = isSelected ? selectedStroke : 'none';
          const strokeWidth = isSelected ? 8 : 0;

          const allPaths = [
            ...(part.path?.common ?? []),
            ...(part.path?.left ?? []),
            ...(part.path?.right ?? []),
          ];

          return allPaths.map((d, idx) => (
            <Path
              key={`${side}_${slug ?? 'part'}_${idx}`}
              d={d}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
          ));
        })}
      </SvgMaleWrapper>
    </View>
  );
}

export function MuscleBodyMap({
  mode,
  size = 'card',
  primaryMuscles = [],
  secondaryMuscles = [],
  recoveryMap,
  selectedMuscle,
  onSelectMuscle,
  targetColor = 'accent',
  overrideSurface,
}: MuscleBodyMapProps) {
  const { colors, isDark } = useTheme();
  const cfg = SIZE_CONFIG[size];
  const effectiveDark = overrideSurface ? overrideSurface === 'dark' : isDark;

  const defaultFill = effectiveDark ? '#2C2C2E' : '#E5E5EA';
  const borderColor = effectiveDark ? '#48484A' : '#C7C7CC';
  const selectedStroke = effectiveDark ? '#FFFFFF' : '#111827';

  const selectedSlugs = useMemo(() => {
    const s = new Set<Slug>();
    if (selectedMuscle) {
      MUSCLE_TO_SLUGS[selectedMuscle].forEach((sl) => s.add(sl));
    }
    return s;
  }, [selectedMuscle]);

  const { palette, bodyData } = useMemo<{
    palette: readonly string[];
    bodyData: ExtendedBodyPart[];
  }>(() => {
    if (mode === 'recovery') {
      const recoveryPalette = [
        colors.recoveryFresh,
        colors.recoveryRecovering,
        colors.recoveryFatigued,
      ] as const;
      const items: ExtendedBodyPart[] = [];
      if (recoveryMap) {
        (Object.keys(MUSCLE_TO_SLUGS) as MuscleGroup[]).forEach((muscle) => {
          const info = recoveryMap[muscle];
          const intensity = !info
            ? 1
            : info.recoveryPct < 55
            ? 3
            : info.recoveryPct < 80
            ? 2
            : 1;
          const isSelected = selectedMuscle === muscle;
          MUSCLE_TO_SLUGS[muscle].forEach((slug) => {
            items.push({
              slug,
              intensity,
              styles: isSelected
                ? { stroke: selectedStroke, strokeWidth: 8 }
                : undefined,
            });
          });
        });
      }
      return { palette: recoveryPalette, bodyData: items };
    }

    const targetPalette =
      targetColor === 'coral'
        ? ([colors.muscleSecondary, colors.musclePrimary] as const)
        : effectiveDark
        ? (['rgba(10,132,255,0.45)', '#0A84FF'] as const)
        : (['rgba(0,122,255,0.38)', '#007AFF'] as const);

    const slugIntensity = new Map<Slug, number>();
    secondaryMuscles.forEach((m) => {
      MUSCLE_TO_SLUGS[m].forEach((slug) => slugIntensity.set(slug, 1));
    });
    primaryMuscles.forEach((m) => {
      MUSCLE_TO_SLUGS[m].forEach((slug) => slugIntensity.set(slug, 2));
    });

    const items: ExtendedBodyPart[] = [];
    slugIntensity.forEach((intensity, slug) => {
      items.push({ slug, intensity });
    });

    return { palette: targetPalette, bodyData: items };
  }, [
    mode,
    recoveryMap,
    selectedMuscle,
    primaryMuscles,
    secondaryMuscles,
    targetColor,
    effectiveDark,
    colors,
    selectedStroke,
  ]);

  const handlePress = (part: ExtendedBodyPart) => {
    if (!onSelectMuscle || !part.slug) return;
    const mapped = SLUG_TO_MUSCLE[part.slug];
    if (mapped) onSelectMuscle(mapped);
  };

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.row, { gap: cfg.gap }]}>
        <StaticBodyWeb
          side="front"
          scale={cfg.scale}
          data={bodyData}
          colors={palette}
          defaultFill={defaultFill}
          border={borderColor}
          selectedSlugs={selectedSlugs}
          selectedStroke={selectedStroke}
        />
        <StaticBodyWeb
          side="back"
          scale={cfg.scale}
          data={bodyData}
          colors={palette}
          defaultFill={defaultFill}
          border={borderColor}
          selectedSlugs={selectedSlugs}
          selectedStroke={selectedStroke}
        />
      </View>
    );
  }

  return (
    <View style={[styles.row, { gap: cfg.gap }]}>
      <Body
        data={bodyData}
        side="front"
        scale={cfg.scale}
        colors={palette}
        defaultFill={defaultFill}
        border={borderColor}
        onBodyPartPress={onSelectMuscle ? handlePress : undefined}
      />
      <Body
        data={bodyData}
        side="back"
        scale={cfg.scale}
        colors={palette}
        defaultFill={defaultFill}
        border={borderColor}
        onBodyPartPress={onSelectMuscle ? handlePress : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
