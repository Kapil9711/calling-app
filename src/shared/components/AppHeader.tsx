import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { ArrowLeft, Headphones, Menu } from 'lucide-react-native';
import { getGutters, getTypography, RADII } from '../theme';

interface AppHeaderProps {
  title?: string;
  showLogo?: boolean;
  showDrawerTrigger?: boolean;
  backButton?: {
    onPress: () => void;
    label?: string;
  };
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title = 'VeloCall',
  showLogo = true,
  showDrawerTrigger = true,
  backButton,
  rightSlot,
}: AppHeaderProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  const navigation = useNavigation();

  const handleOpenDrawer = () => {
    try {
      navigation.dispatch({ type: 'OPEN_DRAWER' });
    } catch {
      // Ignore if rendered outside a Drawer navigator
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        leftGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          flexShrink: 1,
        },
        iconBtn: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        logoBadge: {
          width: r.ms(32),
          height: r.ms(32),
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        titleText: {
          ...typo.titleLg,
          color: colors.onSurface,
        },
        rightGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
      }),
    [r, colors, typo, gutters],
  );

  return (
    <View style={styles.header}>
      <View style={styles.leftGroup}>
        {backButton ? (
          <Pressable
            onPress={backButton.onPress}
            accessibilityRole="button"
            accessibilityLabel={backButton.label ?? 'Back'}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <ArrowLeft size={22} color={colors.onSurface} />
          </Pressable>
        ) : (
          <>
            {showDrawerTrigger && !r.isTablet ? (
              <Pressable
                onPress={handleOpenDrawer}
                accessibilityRole="button"
                accessibilityLabel="Open navigation drawer"
                style={({ pressed }) => [
                  styles.iconBtn,
                  pressed && { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                <Menu size={21} color={colors.onSurface} />
              </Pressable>
            ) : null}
            {showLogo ? (
              <View style={styles.logoBadge}>
                <Headphones size={18} color={colors.onPrimary} />
              </View>
            ) : null}
          </>
        )}
        <Text style={styles.titleText} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {rightSlot ? <View style={styles.rightGroup}>{rightSlot}</View> : null}
    </View>
  );
}
