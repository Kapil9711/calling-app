import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { ShieldAlert } from 'lucide-react-native';
import { getGutters, getTypography, RADII } from '../../shared/theme';

interface PermissionsBannerProps {
  missingCount: number;
  onPressFix: () => void;
}

export function PermissionsBanner({ missingCount, onPressFix }: PermissionsBannerProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        banner: {
          backgroundColor: colors.warningContainer,
          borderWidth: 1,
          borderColor: colors.warning,
          borderRadius: RADII.md,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        left: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          flex: 1,
        },
        text: {
          ...typo.bodySm,
          color: colors.onWarningContainer,
          flex: 1,
        },
        btn: {
          minHeight: 36,
          paddingHorizontal: gutters.md,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        btnText: {
          ...typo.labelSm,
          color: colors.onSurface,
        },
      }),
    [colors, gutters, typo],
  );

  if (missingCount <= 0) return null;

  return (
    <View style={styles.banner}>
      <View style={styles.left}>
        <ShieldAlert size={18} color={colors.onWarningContainer} />
        <Text style={styles.text}>
          {missingCount} LeadCare {missingCount === 1 ? 'permission' : 'permissions'} missing for calling, overlay, or recording.
        </Text>
      </View>
      <Pressable onPress={onPressFix} style={styles.btn}>
        <Text style={styles.btnText}>Enable</Text>
      </Pressable>
    </View>
  );
}
