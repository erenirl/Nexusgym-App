import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Pause, Play } from 'lucide-react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { ExerciseDefinition } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { resolveExerciseGif } from '@/services/exerciseDb';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';

interface ExerciseVisualProps {
  exercise: ExerciseDefinition;
  size?: 'thumbnail' | 'hero';
  circular?: boolean;
  playing?: boolean;
  showPlayToggle?: boolean;
  onTogglePlay?: () => void;
}

export const ExerciseVisual = React.memo(function ExerciseVisual({
  exercise,
  size = 'hero',
  circular = false,
  playing = true,
  showPlayToggle = false,
  onTogglePlay,
}: ExerciseVisualProps) {
  const { isDark } = useTheme();
  const [gifUrl, setGifUrl] = useState<string | null>(exercise.gifUrl ?? null);
  const [resolving, setResolving] = useState(!exercise.gifUrl);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const pulse = useSharedValue(0.4);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    setLoaded(false);

    if (exercise.gifUrl) {
      setGifUrl(exercise.gifUrl);
      setResolving(false);
      return () => {
        mounted = false;
      };
    }

    setGifUrl(null);
    setResolving(true);
    resolveExerciseGif(exercise).then((url) => {
      if (!mounted) return;
      setResolving(false);
      if (url) setGifUrl(url);
      else setFailed(true);
    });

    return () => {
      mounted = false;
    };
  }, [exercise.id, exercise.gifUrl]);

  useEffect(() => {
    if ((resolving || !loaded) && !failed) {
      pulse.value = withRepeat(withTiming(0.85, { duration: 750 }), -1, true);
    } else {
      cancelAnimation(pulse);
    }
    return () => cancelAnimation(pulse);
  }, [resolving, loaded, failed, pulse]);

  const skeletonStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  const isHero = size === 'hero';
  const borderColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)';
  const showFallback = failed || (!resolving && !gifUrl);

  return (
    <View
      style={[
        styles.frame,
        isHero
          ? styles.heroFrame
          : circular
          ? styles.circleThumbFrame
          : styles.thumbFrame,
        { borderColor },
      ]}
    >
      {gifUrl && !failed ? (
        <>
          {!loaded && <Animated.View style={[styles.skeleton, skeletonStyle]} />}
          <Image
            source={{ uri: gifUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={200}
            autoplay={isHero ? playing : false}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            accessibilityLabel={`${exercise.name} demonstration`}
          />
          {Platform.OS === 'web' && isHero && !playing && loaded && (
            <Pressable
              onPress={onTogglePlay}
              style={styles.webPausedOverlay}
              accessibilityLabel="Resume animation"
            >
              <View style={styles.webPausedBadge}>
                <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </Pressable>
          )}
        </>
      ) : resolving && !failed ? (
        <Animated.View style={[styles.skeleton, skeletonStyle]} />
      ) : showFallback ? (
        <View style={styles.fallbackWrap}>
          <MuscleBodyMap
            mode="target"
            size={isHero ? 'card' : 'mini'}
            primaryMuscles={exercise.primaryMuscles}
            secondaryMuscles={exercise.secondaryMuscles}
            targetColor="coral"
            overrideSurface="light"
          />
        </View>
      ) : null}

      {showPlayToggle && isHero && onTogglePlay && (
        <Pressable
          onPress={onTogglePlay}
          accessibilityLabel={playing ? 'Pause animation' : 'Play animation'}
          style={styles.playToggle}
        >
          {playing ? (
            <Pause size={15} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
          )}
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroFrame: {
    width: '100%',
    height: 236,
    borderRadius: 16,
    padding: 8,
  },
  thumbFrame: {
    width: 48,
    height: 48,
    borderRadius: 10,
    padding: 2,
  },
  circleThumbFrame: {
    width: 42,
    height: 42,
    borderRadius: 21,
    padding: 2,
  },
  skeleton: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#F2F2F7',
  },
  fallbackWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPausedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPausedBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(17,24,39,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  playToggle: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(60,60,67,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
