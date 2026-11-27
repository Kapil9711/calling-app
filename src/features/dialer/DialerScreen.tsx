import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Delete, Phone, UserPlus } from 'lucide-react-native';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { ContactFormModal } from '../../shared/components/ContactFormModal';
import { PermissionsBanner } from '../permissions/PermissionsBanner';
import { usePermissionsGuard } from '../permissions/usePermissionsGuard';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import { getInitials, normalizeDigits } from '../../shared/utils/formatters';

interface DialerScreenProps {
  prefillPhone?: string;
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
  embeddedInTablet?: boolean;
}

const KEYPAD_KEYS: { digit: string; letters: string }[] = [
  { digit: '1', letters: ' ' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
];

export function DialerScreen({
  prefillPhone,
  onStartCall,
  embeddedInTablet = false,
}: DialerScreenProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const { status: permStatus, missingItems, requestAllPermissions } = usePermissionsGuard();
  const [dialValue, setDialValue] = useState(prefillPhone || '+91 70871 804');
  const [addContactOpen, setAddContactOpen] = useState(false);

  useEffect(() => {
    if (prefillPhone) {
      setDialValue(prefillPhone);
    }
  }, [prefillPhone]);

  const matches = useMemo(() => {
    const query = dialValue.trim().toLowerCase();
    const digitsQuery = normalizeDigits(dialValue);
    if (!query && !digitsQuery) {
      return contacts.slice(0, 3);
    }
    return contacts
      .filter((c) => {
        const phoneDigits = normalizeDigits(c.phone);
        const matchesDigits = digitsQuery.length > 0 && phoneDigits.includes(digitsQuery);
        const matchesName = c.name.toLowerCase().includes(query);
        return matchesDigits || matchesName;
      })
      .slice(0, 4);
  }, [contacts, dialValue]);

  const handlePressKey = (digit: string) => {
    setDialValue((prev) => prev + digit);
  };

  const handleLongPressZero = () => {
    setDialValue((prev) => prev + '+');
  };

  const handleBackspace = () => {
    setDialValue((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setDialValue('');
  };

  const handleCallPress = async () => {
    const target = dialValue.trim();
    if (!target) return;
    if (!permStatus.CALL_PHONE || !permStatus.READ_PHONE_STATE) {
      await requestAllPermissions();
    }
    const exactMatch = matches.length === 1 ? matches[0] : undefined;
    onStartCall({
      phone: exactMatch?.phone ?? target,
      contactId: exactMatch?.id ?? null,
      contactName: exactMatch?.name,
    });
  };

  const renderHighlightedPhone = (fullPhone: string) => {
    const queryDigits = normalizeDigits(dialValue);
    if (!queryDigits) {
      return <Text style={styles.matchPhone}>{fullPhone}</Text>;
    }
    let matchedCount = 0;
    const chars = fullPhone.split('');
    return (
      <Text style={styles.matchPhone}>
        {chars.map((ch, i) => {
          const isDigit = /\d/.test(ch);
          let highlight = false;
          if (isDigit && matchedCount < queryDigits.length) {
            if (ch === queryDigits[matchedCount]) {
              highlight = true;
              matchedCount += 1;
            }
          } else if (!isDigit && matchedCount > 0 && matchedCount < queryDigits.length) {
            highlight = true;
          }
          return (
            <Text
              key={`${i}-${ch}`}
              style={
                highlight
                  ? { color: colors.primary, fontWeight: '700' }
                  : undefined
              }
            >
              {ch}
            </Text>
          );
        })}
      </Text>
    );
  };

  const isSmall = r.isSmallPhone;
  const keyMinHeight = isSmall ? 52 : r.isTablet ? 68 : 60;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        addContactBtn: {
          minHeight: 40,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.xs,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        addContactText: {
          ...typo.labelMd,
          color: colors.onPrimaryContainer,
        },
        scrollContent: {
          flexGrow: 1,
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          justifyContent: 'space-between',
          gap: gutters.lg,
          flexDirection: r.isTablet ? 'row' : 'column',
          alignItems: r.isTablet ? 'flex-start' : 'stretch',
          maxWidth: r.isTablet ? 980 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        searchPane: {
          flex: r.isTablet ? 1 : undefined,
          gap: gutters.md,
        },
        inputCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          paddingHorizontal: gutters.lg,
          paddingVertical: gutters.sm,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
          ...SHADOWS.sm,
        },
        dialInput: {
          flex: 1,
          ...typo.headlineLg,
          fontFamily: 'SourceCodePro_500Medium',
          color: colors.onSurface,
          paddingVertical: 4,
          fontVariant: ['tabular-nums'],
        },
        backspaceBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        matchesSection: {
          gap: gutters.xs,
        },
        matchesLabel: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          paddingHorizontal: gutters.xs,
        },
        matchCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          paddingHorizontal: gutters.lg,
          paddingVertical: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        matchLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        avatar: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarText: {
          ...typo.labelLg,
        },
        matchName: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        matchPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        keypadPane: {
          flex: r.isTablet ? 1 : undefined,
          alignItems: 'center',
          gap: gutters.lg,
          paddingTop: gutters.xs,
        },
        keypadGrid: {
          width: '100%',
          maxWidth: 340,
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          rowGap: gutters.md,
        },
        dialKey: {
          width: '31%',
          minHeight: keyMinHeight,
          borderRadius: RADII.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        keyDigit: {
          ...typo.headlineMd,
          color: colors.onSurface,
          fontVariant: ['tabular-nums'],
        },
        keyLetters: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          letterSpacing: 1.5,
          marginTop: 1,
        },
        callButton: {
          minHeight: 56,
          width: '100%',
          maxWidth: 340,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.sm,
          ...SHADOWS.md,
        },
        callButtonText: {
          ...typo.titleMd,
          color: colors.onPrimary,
        },
      }),
    [r, colors, gutters, typo, keyMinHeight],
  );

  const inner = (
    <View style={{ flex: 1 }}>
      {!embeddedInTablet ? (
        <AppHeader
          title="VeloCall"
          rightSlot={
            <Pressable
              onPress={() => setAddContactOpen(true)}
              accessibilityRole="button"
              style={styles.addContactBtn}
            >
              <UserPlus size={17} color={colors.onPrimaryContainer} />
              <Text style={styles.addContactText}>Add Contact</Text>
            </Pressable>
          }
        />
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.searchPane}>
          <PermissionsBanner
            missingCount={missingItems.length}
            onPressFix={() => {
              void requestAllPermissions();
            }}
          />

          <View style={styles.inputCard}>
            <TextInput
              value={dialValue}
              onChangeText={setDialValue}
              placeholder="Enter number or name"
              placeholderTextColor={colors.onSurfaceVariant}
              keyboardType="phone-pad"
              style={styles.dialInput}
            />
            <Pressable
              onPress={handleBackspace}
              onLongPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Delete last digit"
              style={({ pressed }) => [
                styles.backspaceBtn,
                pressed && { backgroundColor: colors.surfaceContainerLow },
              ]}
            >
              <Delete size={22} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={styles.matchesSection}>
            <Text style={styles.matchesLabel}>Matches ({matches.length})</Text>
            {matches.map((contact, idx) => {
              const primaryAvatar = idx === 0;
              return (
                <Pressable
                  key={contact.id}
                  onPress={() =>
                    onStartCall({
                      phone: contact.phone,
                      contactId: contact.id,
                      contactName: contact.name,
                    })
                  }
                  style={({ pressed }) => [
                    styles.matchCard,
                    pressed && { borderColor: colors.primary },
                  ]}
                >
                  <View style={styles.matchLeft}>
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: primaryAvatar
                            ? colors.primaryContainer
                            : colors.surfaceContainer,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          {
                            color: primaryAvatar
                              ? colors.onPrimaryContainer
                              : colors.onSurface,
                          },
                        ]}
                      >
                        {getInitials(contact.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.matchName} numberOfLines={1}>
                        {contact.name}
                      </Text>
                      {renderHighlightedPhone(contact.phone)}
                    </View>
                  </View>
                  {contact.lastOutcome ? (
                    <OutcomeBadge outcome={contact.lastOutcome} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3x4 Numeric Keypad & Primary Call Button */}
        <View style={styles.keypadPane}>
          <View style={styles.keypadGrid}>
            {KEYPAD_KEYS.map((k) => (
              <Pressable
                key={k.digit}
                onPress={() => handlePressKey(k.digit)}
                onLongPress={k.digit === '0' ? handleLongPressZero : undefined}
                accessibilityRole="button"
                accessibilityLabel={`Dial ${k.digit}`}
                style={({ pressed }) => [
                  styles.dialKey,
                  pressed && { backgroundColor: colors.primaryContainer },
                ]}
              >
                <Text style={styles.keyDigit}>{k.digit}</Text>
                {k.letters ? <Text style={styles.keyLetters}>{k.letters}</Text> : null}
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={handleCallPress}
            disabled={!dialValue.trim()}
            accessibilityRole="button"
            accessibilityLabel="Call"
            style={({ pressed }) => [
              styles.callButton,
              !dialValue.trim() && { opacity: 0.5 },
              pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Phone size={22} color={colors.onPrimary} fill={colors.onPrimary} />
            <Text style={styles.callButtonText}>Call</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ContactFormModal
        visible={addContactOpen}
        onClose={() => setAddContactOpen(false)}
        initialPhone={dialValue}
      />
    </View>
  );

  if (embeddedInTablet) {
    return <View style={styles.safeArea}>{inner}</View>;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {inner}
    </SafeAreaView>
  );
}
