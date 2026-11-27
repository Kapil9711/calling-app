import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Pause, Play } from 'lucide-react-native';
import { getGutters, getTypography, RADII } from '../theme';
import { formatDuration } from '../utils/formatters';

interface AudioPlayerCardProps {
  durationSeconds: number;
  audioUri?: string | null;
  waveformBars?: number[];
  initialPositionSeconds?: number;
  variant?: 'primary' | 'secondary';
}

const SPEEDS = [1, 1.5, 2] as const;

function toPlayableUri(path?: string | null): string | null {
  if (!path) return null;
  if (
    path.startsWith('file://') ||
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('content://')
  ) {
    return path;
  }
  return `file://${path}`;
}

interface PlayerUIProps {
  isPlaying: boolean;
  position: number;
  total: number;
  speed: number;
  bars: number[];
  variant: 'primary' | 'secondary';
  onTogglePlay: () => void;
  onSeekToSeconds: (seconds: number) => void;
  onCycleSpeed: () => void;
}

function AudioPlayerUI({
  isPlaying,
  position,
  total,
  speed,
  bars,
  variant,
  onTogglePlay,
  onSeekToSeconds,
  onCycleSpeed,
}: PlayerUIProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  const trackWidthRef = useRef(0);

  const safeTotal = Math.max(1, total);
  const progressRatio = Math.min(1, Math.max(0, position / safeTotal));
  const activeBarCount = Math.round(progressRatio * bars.length);
  const useSolidPlay = isPlaying || variant === 'primary';

  const seekAtLocation = (locationX: number) => {
    const width = trackWidthRef.current;
    if (width <= 0) return;
    const ratio = Math.min(1, Math.max(0, locationX / width));
    onSeekToSeconds(ratio * safeTotal);
  };

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    trackWidthRef.current = e.nativeEvent.layout.width;
  };

  const handleTrackTouch = (e: GestureResponderEvent) => {
    seekAtLocation(e.nativeEvent.locationX);
  };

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
        onPress={onTogglePlay}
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
          <Text style={styles.timeText}>{formatDuration(safeTotal)}</Text>
        </View>
      </View>

      <Pressable
        onPress={onCycleSpeed}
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

function NativeAudioPlayer({
  uri,
  fallbackDurationSeconds,
  bars,
  variant,
}: {
  uri: string;
  fallbackDurationSeconds: number;
  bars: number[];
  variant: 'primary' | 'secondary';
}) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const [speedIndex, setSpeedIndex] = useState(0);
  const speed = SPEEDS[speedIndex];

  const total =
    status.duration && status.duration > 0
      ? status.duration
      : Math.max(1, fallbackDurationSeconds);
  const position = status.currentTime ?? 0;

  useEffect(() => {
    try {
      player.setPlaybackRate(speed);
    } catch {
      // Ignore if player not yet loaded
    }
  }, [player, speed]);

  const handleTogglePlay = () => {
    if (status.playing) {
      player.pause();
    } else {
      if (total > 0 && position >= total - 0.3) {
        void player.seekTo(0);
      }
      player.setPlaybackRate(speed);
      player.play();
    }
  };

  const handleSeek = (seconds: number) => {
    void player.seekTo(Math.max(0, Math.min(total, seconds)));
  };

  const handleCycleSpeed = () => {
    const nextIdx = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(nextIdx);
    try {
      player.setPlaybackRate(SPEEDS[nextIdx]);
    } catch {
      // Ignore if not loaded
    }
  };

  return (
    <AudioPlayerUI
      isPlaying={status.playing}
      position={position}
      total={total}
      speed={speed}
      bars={bars}
      variant={variant}
      onTogglePlay={handleTogglePlay}
      onSeekToSeconds={handleSeek}
      onCycleSpeed={handleCycleSpeed}
    />
  );
}

function SimulatedAudioPlayer({
  durationSeconds,
  initialPositionSeconds,
  bars,
  variant,
}: {
  durationSeconds: number;
  initialPositionSeconds: number;
  bars: number[];
  variant: 'primary' | 'secondary';
}) {
  const total = Math.max(1, durationSeconds);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(
    Math.min(total, Math.max(0, initialPositionSeconds)),
  );
  const [speedIndex, setSpeedIndex] = useState(0);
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

  return (
    <AudioPlayerUI
      isPlaying={isPlaying}
      position={position}
      total={total}
      speed={speed}
      bars={bars}
      variant={variant}
      onTogglePlay={() => {
        if (!isPlaying && position >= total) {
          setPosition(0);
        }
        setIsPlaying((prev) => !prev);
      }}
      onSeekToSeconds={(sec) => setPosition(Math.round(sec))}
      onCycleSpeed={() => setSpeedIndex((prev) => (prev + 1) % SPEEDS.length)}
    />
  );
}

export function AudioPlayerCard({
  durationSeconds,
  audioUri,
  waveformBars,
  initialPositionSeconds = 0,
  variant = 'primary',
}: AudioPlayerCardProps) {
  const bars = useMemo(
    () =>
      waveformBars && waveformBars.length > 0
        ? waveformBars
        : [12, 20, 16, 24, 12, 20, 16, 24, 12, 20, 8, 16, 20, 12, 16, 8],
    [waveformBars],
  );

  const playableUri = toPlayableUri(audioUri);

  if (playableUri) {
    return (
      <NativeAudioPlayer
        uri={playableUri}
        fallbackDurationSeconds={durationSeconds}
        bars={bars}
        variant={variant}
      />
    );
  }

  return (
    <SimulatedAudioPlayer
      durationSeconds={durationSeconds}
      initialPositionSeconds={initialPositionSeconds}
      bars={bars}
      variant={variant}
    />
  );
}
