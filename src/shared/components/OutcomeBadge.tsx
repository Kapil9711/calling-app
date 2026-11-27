import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { OutcomeType } from '../types';
import { getGutters, getTypography, RADII } from '../theme';

interface OutcomeBadgeProps {
  outcome: OutcomeType;
  surfaceInverted?: boolean;
}

export function OutcomeBadge({ outcome, surfaceInverted = false }: OutcomeBadgeProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const palette = useMemo(() => {
    if (surfaceInverted) {
      return {
        bg: colors.surface,
        fg: colors.onPrimaryContainer,
      };
    }
    switch (outcome) {
      case 'Sale':
        return { bg: colors.successContainer, fg: colors.onSuccessContainer };
      case 'Interested':
        return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
      case 'Follow up':
        return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
      case 'Callback':
        return { bg: colors.warningContainer, fg: colors.onWarningContainer };
      case 'No answer':
      case 'Busy':
      case 'Wrong number':
      case 'DNC':
      case 'Block':
        return { bg: colors.errorContainer, fg: colors.onErrorContainer };
      default:
        return { bg: colors.surfaceContainer, fg: colors.onSurface };
    }
  }, [outcome, colors, surfaceInverted]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        pill: {
          backgroundColor: palette.bg,
          paddingHorizontal: gutters.sm,
          paddingVertical: 3,
          borderRadius: RADII.full,
          alignSelf: 'flex-start',
        },
        text: {
          ...typo.labelSm,
          color: palette.fg,
        },
      }),
    [palette, gutters, typo],
  );

  return (
    <View style={styles.pill}>
      <Text style={styles.text} numberOfLines={1}>
        {outcome}
      </Text>
    </View>
  );
}
