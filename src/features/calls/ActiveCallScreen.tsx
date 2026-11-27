import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  Disc,
  FileEdit,
  Grid,
  MicOff,
  Pause,
  PhoneOff,
  Volume2,
} from 'lucide-react-native';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { CallManager } from '../../modules/callManager';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import { formatDuration, getInitials } from '../../shared/utils/formatters';

interface ActiveCallScreenProps {
  onCallEnded: () => void;
}

export function ActiveCallScreen({ onCallEnded }: ActiveCallScreenProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const activeCall = useCrmStore((s) => s.activeCall);
  const updateActiveCallQuickNote = useCrmStore((s) => s.updateActiveCallQuickNote);
  const endActiveCall = useCrmStore((s) => s.endActiveCall);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [showQuickNote, setShowQuickNote] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [dtmfInput, setDtmfInput] = useState('');

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isRecordingPaused) {
      pulseAnim.setValue(0.4);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isRecordingPaused, pulseAnim]);

  useEffect(() => {
    if (!activeCall || isOnHold) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeCall, isOnHold]);

  const handleToggleRecordingPause = () => {
    setIsRecordingPaused((prev) => {
      const next = !prev;
      if (CallManager.isAvailable()) {
        if (next) {
          CallManager.pauseRecording();
        } else {
          CallManager.resumeRecording();
        }
      }
      return next;
    });
  };

  const handleEndCall = () => {
    endActiveCall(Math.max(1, elapsedSeconds), !isRecordingPaused);
    onCallEnded();
  };

  useEffect(() => {
    if (!activeCall) {
      onCallEnded();
    }
  }, [activeCall, onCallEnded]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: '#0B0F19',
        },
        container: {
          flex: 1,
          width: '100%',
          maxWidth: 440,
          alignSelf: 'center',
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.xl,
          justifyContent: 'space-between',
        },
        topSection: {
          alignItems: 'center',
          gap: gutters.sm,
          paddingTop: gutters.md,
        },
        recBadge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          paddingHorizontal: gutters.lg,
          paddingVertical: 6,
          borderRadius: RADII.full,
          backgroundColor: isRecordingPaused
            ? 'rgba(31, 41, 55, 0.7)'
            : 'rgba(239, 68, 68, 0.2)',
          borderWidth: 1,
          borderColor: isRecordingPaused
            ? 'rgba(255, 255, 255, 0.1)'
            : 'rgba(239, 68, 68, 0.35)',
        },
        recDot: {
          width: 8,
          height: 8,
          borderRadius: RADII.full,
          backgroundColor: isRecordingPaused ? colors.activeCallTextMuted : '#EF4444',
        },
        recText: {
          ...typo.labelMd,
          color: isRecordingPaused
            ? colors.activeCallTextMuted
            : '#FCA5A5',
          fontWeight: '600',
        },
        timerRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          marginTop: 2,
        },
        timerText: {
          ...typo.headlineMd,
          fontFamily: 'SourceCodePro_500Medium',
          color: colors.activeCallText,
          fontVariant: ['tabular-nums'],
          fontSize: 22,
        },
        equalizerBars: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          height: 16,
        },
        eqBar: {
          width: 2.5,
          backgroundColor: colors.activeCallPrimary,
          borderRadius: RADII.full,
        },
        centerSection: {
          alignItems: 'center',
          gap: gutters.md,
          paddingVertical: gutters.lg,
        },
        outerGlowCircle: {
          width: 128,
          height: 128,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderColor: 'rgba(164, 118, 255, 0.3)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatar: {
          width: 96,
          height: 96,
          borderRadius: RADII.full,
          backgroundColor: colors.activeCallPrimaryContainer,
          borderWidth: 1.5,
          borderColor: colors.activeCallPrimary,
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.md,
        },
        avatarText: {
          ...typo.displayLgMobile,
          color: colors.activeCallOnPrimaryContainer,
          fontWeight: '700',
        },
        callerName: {
          ...typo.displayLgMobile,
          color: colors.activeCallText,
          textAlign: 'center',
          fontWeight: '700',
        },
        callerPhone: {
          ...typo.monoMd,
          color: colors.activeCallTextMuted,
          textAlign: 'center',
        },
        tagsRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: gutters.sm,
        },
        secondaryPill: {
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: colors.activeCallSecondary,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.1)',
        },
        secondaryPillText: {
          ...typo.labelMd,
          color: colors.activeCallOnSecondary,
          fontWeight: '600',
        },
        neutralPill: {
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: 'rgba(31, 41, 55, 0.7)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.1)',
        },
        neutralPillText: {
          ...typo.labelMd,
          color: colors.activeCallText,
        },
        inlineBox: {
          width: '100%',
          backgroundColor: 'rgba(31, 41, 55, 0.65)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.12)',
          borderRadius: RADII.xl,
          padding: gutters.md,
          gap: gutters.sm,
          ...SHADOWS.md,
        },
        quickNoteInput: {
          ...typo.bodyMd,
          color: colors.activeCallText,
          minHeight: 50,
        },
        dtmfDisplay: {
          ...typo.monoMd,
          color: colors.activeCallText,
          textAlign: 'center',
          fontWeight: '600',
        },
        dtmfGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 8,
        },
        dtmfKey: {
          width: 58,
          height: 42,
          borderRadius: RADII.full,
          backgroundColor: 'rgba(55, 65, 81, 0.8)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.1)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        dtmfKeyText: {
          ...typo.titleSm,
          color: colors.activeCallText,
          fontWeight: '600',
        },
        bottomSection: {
          alignItems: 'center',
          gap: gutters.lg,
          paddingBottom: gutters.sm,
          width: '100%',
        },
        // Dark Glass Control Deck
        controlDeck: {
          width: '100%',
          backgroundColor: 'rgba(31, 41, 55, 0.55)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.12)',
          borderRadius: 20,
          padding: gutters.lg,
        },
        controlsGrid: {
          width: '100%',
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          rowGap: gutters.md,
        },
        controlItem: {
          width: '30%',
          alignItems: 'center',
          gap: gutters.xs,
        },
        controlCircle: {
          width: 56,
          height: 56,
          borderRadius: RADII.full,
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.sm,
        },
        controlLabel: {
          ...typo.labelSm,
          color: colors.activeCallTextMuted,
          textAlign: 'center',
          fontSize: 11,
        },
        endCallBtn: {
          minHeight: 56,
          width: '100%',
          borderRadius: RADII.full,
          backgroundColor: '#DC2626',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.sm,
          ...SHADOWS.lg,
        },
        endCallText: {
          ...typo.titleMd,
          color: '#FFFFFF',
          fontWeight: '700',
        },
      }),
    [r, colors, gutters, typo, isRecordingPaused],
  );

  if (!activeCall) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={styles.callerPhone}>No active call</Text>
        </View>
      </SafeAreaView>
    );
  }

  const controls: {
    key: string;
    label: string;
    active: boolean;
    onPress: () => void;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    {
      key: 'mute',
      label: 'Mute',
      active: isMuted,
      onPress: () => setIsMuted((p) => !p),
      Icon: MicOff,
    },
    {
      key: 'keypad',
      label: 'Keypad',
      active: showKeypad,
      onPress: () => setShowKeypad((p) => !p),
      Icon: Grid,
    },
    {
      key: 'speaker',
      label: 'Speaker',
      active: isSpeaker,
      onPress: () => setIsSpeaker((p) => !p),
      Icon: Volume2,
    },
    {
      key: 'hold',
      label: isOnHold ? 'Resume' : 'Hold',
      active: isOnHold,
      onPress: () => setIsOnHold((p) => !p),
      Icon: Pause,
    },
    {
      key: 'note',
      label: 'Quick Note',
      active: showQuickNote,
      onPress: () => setShowQuickNote((p) => !p),
      Icon: FileEdit,
    },
    {
      key: 'rec',
      label: isRecordingPaused ? 'Resume Rec' : 'Pause Rec',
      active: isRecordingPaused,
      onPress: handleToggleRecordingPause,
      Icon: Disc,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <AmbientCanvas isDark={true} />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          {/* Top Recording Status & Timer with Equalizer */}
          <View style={styles.topSection}>
            <View style={styles.recBadge}>
              <Animated.View style={[styles.recDot, { opacity: pulseAnim }]} />
              <Text style={styles.recText}>
                {isRecordingPaused
                  ? 'Recording Paused'
                  : isOnHold
                  ? 'Call On Hold'
                  : 'Recording Active'}
              </Text>
            </View>
            <View style={styles.timerRow}>
              <Text style={styles.timerText}>{formatDuration(elapsedSeconds)}</Text>
              {!isRecordingPaused && !isOnHold ? (
                <View style={styles.equalizerBars}>
                  <View style={[styles.eqBar, { height: 8 }]} />
                  <View style={[styles.eqBar, { height: 16 }]} />
                  <View style={[styles.eqBar, { height: 12 }]} />
                  <View style={[styles.eqBar, { height: 16 }]} />
                  <View style={[styles.eqBar, { height: 8 }]} />
                </View>
              ) : null}
            </View>
          </View>

          {/* Center Spatial Glowing Caller Card */}
          <View style={styles.centerSection}>
            <View style={styles.outerGlowCircle}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {getInitials(activeCall.contactName)}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text style={styles.callerName}>{activeCall.contactName}</Text>
              <Text style={styles.callerPhone}>{activeCall.phone}</Text>
            </View>

            <View style={styles.tagsRow}>
              {activeCall.lastTag ? (
                <View style={styles.secondaryPill}>
                  <Text style={styles.secondaryPillText}>
                    Last tag: {activeCall.lastTag}
                  </Text>
                </View>
              ) : null}
              {activeCall.tags.slice(0, 2).map((tag) => (
                <View key={tag} style={styles.neutralPill}>
                  <Text style={styles.neutralPillText}>{tag}</Text>
                </View>
              ))}
            </View>

            {showQuickNote ? (
              <View style={styles.inlineBox}>
                <TextInput
                  value={activeCall.quickNote}
                  onChangeText={updateActiveCallQuickNote}
                  placeholder="Jot a quick note for post-call disposition..."
                  placeholderTextColor={colors.activeCallTextMuted}
                  multiline
                  style={styles.quickNoteInput}
                />
              </View>
            ) : null}

            {showKeypad ? (
              <View style={styles.inlineBox}>
                <Text style={styles.dtmfDisplay}>{dtmfInput || 'DTMF Keypad'}</Text>
                <View style={styles.dtmfGrid}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(
                    (d) => (
                      <Pressable
                        key={d}
                        onPress={() => setDtmfInput((prev) => prev + d)}
                        style={styles.dtmfKey}
                      >
                        <Text style={styles.dtmfKeyText}>{d}</Text>
                      </Pressable>
                    ),
                  )}
                </View>
              </View>
            ) : null}
          </View>

          {/* Bottom Frosted Glass Control Deck + Large Red End Call */}
          <View style={styles.bottomSection}>
            <View style={styles.controlDeck}>
              <View style={styles.controlsGrid}>
                {controls.map(({ key, label, active, onPress, Icon }) => (
                  <Pressable
                    key={key}
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={styles.controlItem}
                  >
                    <View
                      style={[
                        styles.controlCircle,
                        {
                          backgroundColor: active
                            ? colors.activeCallPrimaryContainer
                            : 'rgba(55, 65, 81, 0.75)',
                          borderColor: active
                            ? colors.activeCallPrimary
                            : 'rgba(255, 255, 255, 0.12)',
                        },
                      ]}
                    >
                      <Icon
                        size={22}
                        color={
                          active
                            ? colors.activeCallOnPrimaryContainer
                            : colors.activeCallText
                        }
                      />
                    </View>
                    <Text style={styles.controlLabel}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable
              onPress={handleEndCall}
              accessibilityRole="button"
              accessibilityLabel="End Call"
              style={({ pressed }) => [
                styles.endCallBtn,
                pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
              ]}
            >
              <PhoneOff size={22} color="#FFFFFF" />
              <Text style={styles.endCallText}>End Call</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
