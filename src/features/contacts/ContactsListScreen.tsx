import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Phone, Search, UserPlus } from 'lucide-react-native';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { ContactFormModal } from '../../shared/components/ContactFormModal';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import { getInitials } from '../../shared/utils/formatters';

interface ContactsListScreenProps {
  onOpenContactDetail: (params: {
    contactId?: string | null;
    phone?: string;
    contactName?: string;
  }) => void;
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
  embeddedInTablet?: boolean;
}

export function ContactsListScreen({
  onOpenContactDetail,
  onStartCall,
  embeddedInTablet = false,
}: ContactsListScreenProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.company?.toLowerCase().includes(q) ?? false) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [contacts, search]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        addBtn: {
          minHeight: 40,
          paddingHorizontal: gutters.md,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        addBtnText: {
          ...typo.labelMd,
          color: colors.onPrimaryContainer,
        },
        searchBarContainer: {
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
        },
        searchWrap: {
          minHeight: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceDim,
          paddingHorizontal: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        searchInput: {
          flex: 1,
          ...typo.bodyMd,
          color: colors.onSurface,
        },
        listContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          paddingBottom: embeddedInTablet ? gutters.xl : 96,
          gap: gutters.sm,
          maxWidth: r.isTablet ? 980 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        card: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        cardLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        avatar: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarText: {
          ...typo.titleSm,
          color: colors.onPrimaryContainer,
        },
        name: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        phone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        subMeta: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        cardRight: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        callBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [r, colors, gutters, typo, embeddedInTablet],
  );

  const inner = (
    <View style={{ flex: 1 }}>
      {!embeddedInTablet ? (
        <AppHeader
          title="Contacts"
          rightSlot={
            <Pressable onPress={() => setModalOpen(true)} style={styles.addBtn}>
              <UserPlus size={16} color={colors.onPrimaryContainer} />
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          }
        />
      ) : null}

      <View style={styles.searchBarContainer}>
        <View style={styles.searchWrap}>
          <Search size={18} color={colors.onSurfaceVariant} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search contacts, phone, company, or tags..."
            placeholderTextColor={colors.onSurfaceVariant}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              onOpenContactDetail({
                contactId: item.id,
                phone: item.phone,
                contactName: item.name,
              })
            }
            style={({ pressed }) => [
              styles.card,
              pressed && { borderColor: colors.primary },
            ]}
          >
            <View style={styles.cardLeft}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.phone} numberOfLines={1}>
                  {item.phone}
                </Text>
                {item.company || item.location ? (
                  <Text style={styles.subMeta} numberOfLines={1}>
                    {[item.company, item.location].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.cardRight}>
              {item.lastOutcome ? <OutcomeBadge outcome={item.lastOutcome} /> : null}
              <Pressable
                onPress={() =>
                  onStartCall({
                    phone: item.phone,
                    contactId: item.id,
                    contactName: item.name,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`Call ${item.name}`}
                style={styles.callBtn}
              >
                <Phone size={18} color={colors.onPrimaryContainer} />
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      <ContactFormModal visible={modalOpen} onClose={() => setModalOpen(false)} />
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
