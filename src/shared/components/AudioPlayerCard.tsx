import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Pause, Play } from 'lucide-react-native';
import { getGutters, getTypography, RADII } from '../theme';
import { formatDuration } from '../utils/formatters';

interface AudioPlayerCardProps {
  durationSeconds: number;
  waveformBars?: number[];
  initialPositionSeconds?: number;
  variant?: 'primary' | 'secondary';
}

const SPEEDS = [1, 1.5, 2] as const;

export function AudioPlayerCard({
  durationSeconds,
  waveformBars,
  initialPositionSeconds = 0,
  variant = 'primary',
}: AudioPlayerCardProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const total = Math.max(1, durationSeconds);
  const bars = useMemo(
    () =>
      waveformBars && waveformBars.length > 0
        ? waveformBars
        : [12, 20, 16, 24, 12, 20, 16, 24, 12, 20, 8, 16, 20, 12, 16, 8],
    [waveformBars],
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(
    Math.min(total, Math.max(0, initialPositionSeconds)),
  );
  const [speedIndex, setSpeedIndex] = useState(0);
  const trackWidthRef = useRef(0);

  const speed = SPEEDS[speedIndex];

  useEffect(() => {
    setIsPlaying(false);
    setPosition(Math.min(total, Math.max(0, initialPositionSeconds)));
  }, [total, initialPositionSeconds]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setPosition((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= total) {
          setIsPlaying(false);
          return total;
        }
        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [isPlaying, speed, total]);

  const progressRatio = Math.min(1, Math.max(0, position / total));
  const activeBarCount = Math.round(progressRatio * bars.length);

  const handleTogglePlay = () => {
    if (!isPlaying && position >= total) {
      setPosition(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleCycleSpeed = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
  };

  const seekAtLocation = (locationX: number) => {
    const width = trackWidthRef.current;
    if (width <= 0) return;
    const ratio = Math.min(1, Math.max(0, locationX / width));
    setPosition(Math.round(ratio * total));
  };

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    trackWidthRef.current = e.nativeEvent.layout.width;
  };

  const handleTrackTouch = (e: GestureResponderEvent) => {
    seekAtLocation(e.nativeEvent.locationX);
  };

  const useSolidPlay = isPlaying || variant === 'primary';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
        },
        playBtn: {
          width: r.isTablet ? 44 : 40,
          height: r.isTablet ? 44 : 40,
          borderRadius: RADII.full,
          backgroundColor: useSolidPlay ? colors.primary : colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        centerColumn: {
          flex: 1,
          gap: 4,
          minWidth: 0,
        },
        waveformTrack: {
          height: 28,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 3,
        },
        bar: {
          flex: 1,
          maxWidth: 6,
          minWidth: 3,
          borderRadius: RADII.full,
        },
        timeRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        timeText: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
        },
        speedBtn: {
          minHeight: r.isTablet ? 36 : 32,
          minWidth: 44,
          paddingHorizontal: gutters.sm,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        speedText: {
          ...typo.monoSm,
          color: colors.onSurface,
        },
      }),
    [r, colors, gutters, typo, useSolidPlay],
  );

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handleTogglePlay}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause recording' : 'Play recording'}
        style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.88 }]}
      >
        {isPlaying ? (
          <Pause
            size={18}
            color={useSolidPlay ? colors.onPrimary : colors.onPrimaryContainer}
            fill={useSolidPlay ? colors.onPrimary : colors.onPrimaryContainer}
          />
        ) : (
          <Play
            size={18}
            color={useSolidPlay ? colors.onPrimary : colors.onPrimaryContainer}
            fill={useSolidPlay ? colors.onPrimary : colors.onPrimaryContainer}
          />
        )}
      </Pressable>

      <View style={styles.centerColumn}>
        <View
          style={styles.waveformTrack}
          onLayout={handleTrackLayout}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={handleTrackTouch}
          onResponderMove={handleTrackTouch}
          accessibilityRole="adjustable"
          accessibilityLabel="Audio waveform scrubber"
        >
          {bars.map((height, idx) => {
            const isActive = idx < activeBarCount;
            return (
              <View
                key={`${idx}-${height}`}
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: isActive ? colors.primary : colors.outlineVariant,
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(position)}</Text>
          <Text style={styles.timeText}>{formatDuration(total)}</Text>
        </View>
      </View>

      <Pressable
        onPress={handleCycleSpeed}
        accessibilityRole="button"
        accessibilityLabel={`Playback speed ${speed}x`}
        style={({ pressed }) => [
          styles.speedBtn,
          pressed && { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <Text style={styles.speedText}>{speed}x</Text>
      </Pressable>
    </View>
  );
}
