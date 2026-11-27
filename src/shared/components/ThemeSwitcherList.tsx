import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme, type ColorSchemeSetting } from 'react-native-fluid-styles';
import { Check, Moon, Palette, Smartphone, Sun } from 'lucide-react-native';
import {
  getGutters,
  getTypography,
  RADII,
  SHADOWS,
  THEME_CATALOG,
} from '../theme';

interface ThemeSwitcherListProps {
  compact?: boolean;
  onSelectTheme?: () => void;
}

const APPEARANCE_OPTIONS: {
  value: ColorSchemeSetting;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Smartphone },
];

export function ThemeSwitcherList({
  compact = false,
  onSelectTheme,
}: ThemeSwitcherListProps) {
  const r = useResponsive();
  const {
    theme,
    themeName,
    colorSchemeSetting,
    setTheme,
    setColorScheme,
  } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          gap: compact ? gutters.sm : gutters.lg,
        },
        sectionHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        sectionTitle: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
        },
        appearanceRow: {
          flexDirection: 'row',
          gap: gutters.xs,
          backgroundColor: colors.surfaceContainer,
          padding: 4,
          borderRadius: RADII.md,
        },
        appearanceBtn: {
          flex: 1,
          minHeight: compact ? 36 : 40,
          borderRadius: RADII.default,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        },
        appearanceLabel: {
          ...typo.labelMd,
        },
        list: {
          gap: gutters.sm,
        },
        themeCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderRadius: RADII.md,
          paddingHorizontal: compact ? gutters.md : gutters.lg,
          paddingVertical: compact ? gutters.sm : gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        leftGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        swatchStack: {
          width: compact ? 36 : 42,
          height: compact ? 36 : 42,
          borderRadius: RADII.md,
          borderWidth: 1,
          padding: 4,
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        },
        swatchDotPrimary: {
          width: compact ? 14 : 16,
          height: compact ? 14 : 16,
          borderRadius: RADII.full,
        },
        swatchBarContainer: {
          width: '100%',
          height: 6,
          borderRadius: RADII.full,
        },
        themeLabel: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        themeSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        checkCircle: {
          width: 24,
          height: 24,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [colors, compact, gutters, typo],
  );

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Palette size={14} color={colors.onSurfaceVariant} />
        <Text style={styles.sectionTitle}>Appearance</Text>
      </View>

      <View style={styles.appearanceRow}>
        {APPEARANCE_OPTIONS.map(({ value, label, Icon }) => {
          const active = colorSchemeSetting === value;
          return (
            <Pressable
              key={value}
              onPress={() => setColorScheme(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.appearanceBtn,
                active && {
                  backgroundColor: colors.surface,
                  ...SHADOWS.sm,
                },
              ]}
            >
              <Icon
                size={15}
                color={active ? colors.primary : colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.appearanceLabel,
                  { color: active ? colors.onSurface : colors.onSurfaceVariant },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Theme Palette</Text>
      </View>

      <View style={styles.list}>
        {THEME_CATALOG.map((item) => {
          const selected = themeName === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                setTheme(item.id);
                onSelectTheme?.();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.themeCard,
                {
                  borderColor: selected ? colors.primary : colors.outlineVariant,
                  backgroundColor: selected
                    ? colors.primaryContainer
                    : colors.surface,
                },
              ]}
            >
              <View style={styles.leftGroup}>
                <View
                  style={[
                    styles.swatchStack,
                    {
                      backgroundColor: item.swatchCanvas,
                      borderColor: item.swatchContainer,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatchDotPrimary,
                      { backgroundColor: item.swatchPrimary },
                    ]}
                  />
                  <View
                    style={[
                      styles.swatchBarContainer,
                      { backgroundColor: item.swatchContainer },
                    ]}
                  />
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={[
                      styles.themeLabel,
                      selected && { color: colors.onPrimaryContainer },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {!compact ? (
                    <Text
                      style={[
                        styles.themeSub,
                        selected && { color: colors.onPrimaryContainer },
                      ]}
                      numberOfLines={1}
                    >
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>

              {selected ? (
                <View style={styles.checkCircle}>
                  <Check size={14} color={colors.onPrimary} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
