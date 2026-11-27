import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useResponsive, useTheme } from "react-native-fluid-styles";
import {
  Delete,
  Grid,
  Phone,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react-native";
import { useCrmStore } from "../../shared/store/useCrmStore";
import { Contact } from "../../shared/types";
import { OutcomeBadge } from "../../shared/components/OutcomeBadge";
import { ContactFormModal } from "../../shared/components/ContactFormModal";
import { AppHeader } from "../../shared/components/AppHeader";
import { getGutters, getTypography, RADII, SHADOWS } from "../../shared/theme";
import { getInitials, normalizeDigits } from "../../shared/utils/formatters";

interface DialerScreenProps {
  prefillPhone?: string;
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
  embeddedInTablet?: boolean;
}

interface SearchableContact {
  contact: Contact;
  normalizedPhone: string;
  normalizedName: string;
  suffix10: string;
}

const KEYPAD_KEYS: { digit: string; letters: string }[] = [
  { digit: "1", letters: "" },
  { digit: "2", letters: "ABC" },
  { digit: "3", letters: "DEF" },
  { digit: "4", letters: "GHI" },
  { digit: "5", letters: "JKL" },
  { digit: "6", letters: "MNO" },
  { digit: "7", letters: "PQRS" },
  { digit: "8", letters: "TUV" },
  { digit: "9", letters: "WXYZ" },
  { digit: "*", letters: "" },
  { digit: "0", letters: "+" },
  { digit: "#", letters: "" },
];

/**
 * High-performance O(log N) binary search for prefix matches in a sorted list.
 */
function binarySearchPrefix(
  arr: SearchableContact[],
  keyGetter: (item: SearchableContact) => string,
  prefix: string,
  limit = 50,
): SearchableContact[] {
  if (!prefix || arr.length === 0) return [];

  let low = 0;
  let high = arr.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (keyGetter(arr[mid]) < prefix) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  const results: SearchableContact[] = [];
  for (let i = low; i < arr.length && results.length < limit; i += 1) {
    const key = keyGetter(arr[i]);
    if (key.startsWith(prefix)) {
      results.push(arr[i]);
    } else {
      break;
    }
  }
  return results;
}

export function DialerScreen({
  prefillPhone,
  onStartCall,
  embeddedInTablet = false,
}: DialerScreenProps) {
  const r = useResponsive();
  const insets = useSafeAreaInsets();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === "dark";
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const [dialValue, setDialValue] = useState(prefillPhone || "");
  const [debouncedDialValue, setDebouncedDialValue] = useState(
    prefillPhone || "",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [dialpadModalVisible, setDialpadModalVisible] = useState(true);

  useEffect(() => {
    if (prefillPhone) {
      setDialValue(prefillPhone);
      setDebouncedDialValue(prefillPhone);
      setDialpadModalVisible(true);
    }
  }, [prefillPhone]);

  // Debounce user keypad input for contact filtering to keep keypad 100% fluid
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDialValue(dialValue);
    }, 150);
    return () => clearTimeout(timer);
  }, [dialValue]);

  // Pre-index contacts once (cached when contacts change)
  const indexedContacts = useMemo<SearchableContact[]>(() => {
    return contacts.map((c) => {
      const normPhone = normalizeDigits(c.phone);
      return {
        contact: c,
        normalizedPhone: normPhone,
        normalizedName: c.name.toLowerCase().trim(),
        suffix10: normPhone.length > 10 ? normPhone.slice(-10) : normPhone,
      };
    });
  }, [contacts]);

  // Pre-sorted arrays for O(log N) binary search lookups
  const sortedByPhone = useMemo(() => {
    return [...indexedContacts].sort((a, b) =>
      a.normalizedPhone.localeCompare(b.normalizedPhone),
    );
  }, [indexedContacts]);

  const sortedBySuffix = useMemo(() => {
    return [...indexedContacts].sort((a, b) =>
      a.suffix10.localeCompare(b.suffix10),
    );
  }, [indexedContacts]);

  const sortedByName = useMemo(() => {
    return [...indexedContacts].sort((a, b) =>
      a.normalizedName.localeCompare(b.normalizedName),
    );
  }, [indexedContacts]);

  // Instantaneous O(log N) binary search filter using debounced input or search query
  const filteredContacts = useMemo<Contact[]>(() => {
    const rawFilter = searchQuery.trim() || debouncedDialValue.trim();
    const rawDigits = normalizeDigits(rawFilter);
    const query = rawFilter.toLowerCase();

    if (!rawDigits && !query) {
      return sortedByName.map((i) => i.contact);
    }

    const seenIds = new Set<string>();
    const matched: Contact[] = [];

    // 1. Binary search on phone prefix
    if (rawDigits.length > 0) {
      const phoneMatches = binarySearchPrefix(
        sortedByPhone,
        (i) => i.normalizedPhone,
        rawDigits,
        30,
      );
      for (const item of phoneMatches) {
        if (!seenIds.has(item.contact.id)) {
          seenIds.add(item.contact.id);
          matched.push(item.contact);
        }
      }

      // 2. Binary search on last 10 digits suffix
      if (rawDigits.length <= 10) {
        const suffixMatches = binarySearchPrefix(
          sortedBySuffix,
          (i) => i.suffix10,
          rawDigits,
          20,
        );
        for (const item of suffixMatches) {
          if (!seenIds.has(item.contact.id)) {
            seenIds.add(item.contact.id);
            matched.push(item.contact);
          }
        }
      }
    }

    // 3. Binary search on name prefix
    if (query.length > 0) {
      const nameMatches = binarySearchPrefix(
        sortedByName,
        (i) => i.normalizedName,
        query,
        20,
      );
      for (const item of nameMatches) {
        if (!seenIds.has(item.contact.id)) {
          seenIds.add(item.contact.id);
          matched.push(item.contact);
        }
      }
    }

    return matched;
  }, [sortedByPhone, sortedBySuffix, sortedByName, debouncedDialValue]);

  const handlePressKey = (digit: string) => {
    setDialValue((prev) => prev + digit);
  };

  const handleLongPressZero = () => {
    setDialValue((prev) => prev + "+");
  };

  const handleBackspace = () => {
    setDialValue((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setDialValue("");
    setDebouncedDialValue("");
  };

  const handleCallNumber = (targetPhone?: string, contact?: Contact) => {
    const phoneToCall = (targetPhone || dialValue).trim();
    if (!phoneToCall) return;

    const matchedContact =
      contact ||
      contacts.find(
        (c) => normalizeDigits(c.phone) === normalizeDigits(phoneToCall),
      );

    onStartCall({
      phone: phoneToCall,
      contactId: matchedContact?.id ?? null,
      contactName: matchedContact?.name,
    });
  };

  const renderHighlightedPhone = (fullPhone: string) => {
    const queryDigits = normalizeDigits(debouncedDialValue);
    if (!queryDigits) {
      return <Text style={styles.contactPhone}>{fullPhone}</Text>;
    }
    let matchedCount = 0;
    const chars = fullPhone.split("");
    return (
      <Text style={styles.contactPhone}>
        {chars.map((ch, i) => {
          const isDigit = /\d/.test(ch);
          let highlight = false;
          if (isDigit && matchedCount < queryDigits.length) {
            if (ch === queryDigits[matchedCount]) {
              highlight = true;
              matchedCount += 1;
            }
          } else if (
            !isDigit &&
            matchedCount > 0 &&
            matchedCount < queryDigits.length
          ) {
            highlight = true;
          }
          return (
            <Text
              key={`${i}-${ch}`}
              style={
                highlight
                  ? { color: colors.primary, fontWeight: "700" }
                  : { color: colors.onSurfaceVariant }
              }
            >
              {ch}
            </Text>
          );
        })}
      </Text>
    );
  };

  // Bottom tab bar height clearance: dock height (~60dp) + bottom insets + margin
  const bottomTabClearance = Math.max(10, insets.bottom) + 76;
  const sheetContentBottomPadding = bottomTabClearance;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        container: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        // Contact List Header
        listHeaderRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.sm,
          paddingBottom: 6,
        },
        listHeaderTitle: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: "uppercase",
          letterSpacing: 0.8,
          fontWeight: "700",
        },
        listHeaderCount: {
          ...typo.labelSm,
          color: colors.primary,
          fontWeight: "600",
        },
        // Contact List FlatList
        contactListContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: 4,
          paddingBottom: bottomTabClearance + 80,
          gap: 6,
        },
        contactCard: {
          backgroundColor: colors.surface,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: gutters.md,
        },
        contactLeft: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        avatar: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        },
        avatarText: {
          ...typo.titleSm,
          color: colors.onPrimaryContainer,
          fontWeight: "700",
        },
        contactName: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: "600",
        },
        contactPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        contactMeta: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontSize: 11,
          marginTop: 1,
        },
        quickCallBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        },
        // Empty State
        emptyContainer: {
          paddingVertical: gutters.section,
          paddingHorizontal: gutters.lg,
          alignItems: "center",
          justifyContent: "center",
          gap: gutters.xs,
        },
        emptyTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: "600",
          textAlign: "center",
        },
        emptySub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          textAlign: "center",
          maxWidth: 280,
        },
        addContactCta: {
          marginTop: gutters.sm,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.primary,
          paddingHorizontal: gutters.md,
          paddingVertical: 8,
          borderRadius: RADII.full,
        },
        addContactCtaText: {
          ...typo.labelMd,
          color: colors.primary,
          fontWeight: "600",
        },
        // Search Bar matching screenshot background
        searchBarContainer: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: gutters.sm,
        },
        searchBar: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.sm,
          backgroundColor: colors.surface,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          paddingHorizontal: gutters.md,
          minHeight: 46,
        },
        searchInput: {
          flex: 1,
          ...typo.bodyMd,
          color: colors.onSurface,
          paddingVertical: 0,
        },
        // Modal Sheet Styles matching the screenshot
        modalOverlay: {
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.42)",
          justifyContent: r.isTablet ? "center" : "flex-end",
          alignItems: r.isTablet ? "center" : "stretch",
        },
        backdropDismiss: {
          ...StyleSheet.absoluteFill,
        },
        modalSheet: {
          backgroundColor: isDark ? colors.surface : "#FFFFFF",
          width: r.isTablet ? Math.min(440, r.width - 48) : "100%",
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          borderBottomLeftRadius: r.isTablet ? 32 : 0,
          borderBottomRightRadius: r.isTablet ? 32 : 0,
          paddingTop: 12,
          paddingBottom: Math.max(20, insets.bottom + 12),
          paddingHorizontal: 24,
          alignItems: "center",
          ...SHADOWS.sheet,
        },
        handleBar: {
          width: 44,
          height: 4,
          borderRadius: RADII.full,
          backgroundColor: isDark ? colors.outlineVariant : "#E5E7EB",
          marginBottom: 10,
        },
        theySeeText: {
          fontSize: 14,
          color: isDark ? colors.onSurfaceVariant : "#6B7280",
          fontWeight: "400",
          textAlign: "center",
          marginBottom: 16,
        },
        dialDisplayRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 40,
          paddingHorizontal: 12,
          marginBottom: 4,
        },
        dialDisplayText: {
          fontSize: 28,
          fontWeight: "700",
          color: colors.onSurface,
          fontVariant: ["tabular-nums"],
          textAlign: "center",
        },
        backspaceBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          alignItems: "center",
          justifyContent: "center",
          marginLeft: 10,
        },
        // 3x4 Clean Borderless Keypad Grid
        keypadGrid: {
          width: "100%",
          maxWidth: 330,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          rowGap: 10,
        },
        dialKey: {
          width: "33.33%",
          height: 64,
          alignItems: "center",
          justifyContent: "center",
        },
        keyDigit: {
          fontSize: 32,
          lineHeight: 36,
          fontWeight: "400",
          color: colors.onSurface,
          fontVariant: ["tabular-nums"],
        },
        keyLetters: {
          fontSize: 10,
          color: isDark ? colors.onSurfaceVariant : "#9CA3AF",
          letterSpacing: 2,
          fontWeight: "600",
          marginTop: 2,
        },
        // Soft Lavender Pill Call Button
        callPillButton: {
          width: 195,
          height: 56,
          borderRadius: 28,
          backgroundColor: isDark ? "#8B5CF6" : "#C4B5FD",
          alignItems: "center",
          justifyContent: "center",
          marginTop: 18,
          marginBottom: 16,
          ...SHADOWS.sm,
        },
        // Vibrant Purple Circle (X) Close Button
        closeCircleButton: {
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: "#7C3AED",
          alignItems: "center",
          justifyContent: "center",
          ...SHADOWS.md,
        },
        // Floating Keypad FAB when Modal is closed
        floatingFabWrapper: {
          position: "absolute",
          bottom: bottomTabClearance + 8,
          alignSelf: "center",
          zIndex: 35,
        },
        floatingFab: {
          width: 58,
          height: 58,
          borderRadius: 29,
          backgroundColor: "#7C3AED",
          alignItems: "center",
          justifyContent: "center",
          ...SHADOWS.md,
        },
      }),
    [
      colors,
      typo,
      gutters,
      isDark,
      insets.bottom,
      bottomTabClearance,
      r.isTablet,
      r.width,
    ],
  );

  const inner = (
    <View style={styles.container}>
      {/* Top Header */}
      <AppHeader
        title="Smart Dialer"
        rightSlot={
          <Pressable
            onPress={() => setAddContactOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Add Contact"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              minHeight: 38,
              paddingHorizontal: gutters.md,
              borderRadius: RADII.full,
              backgroundColor: colors.primaryContainer,
            }}
          >
            <UserPlus size={16} color={colors.onPrimaryContainer} />
            <Text
              style={{
                ...typo.labelMd,
                color: colors.onPrimaryContainer,
                fontWeight: "600",
              }}
            >
              Add
            </Text>
          </Pressable>
        }
      />

      {/* Search Bar matching screenshot */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <Search size={18} color={colors.onSurfaceVariant} />
          <TextInput
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setDialValue(text);
            }}
            placeholder="Search name, number or message"
            placeholderTextColor={colors.onSurfaceVariant}
            style={styles.searchInput}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Contact List Section Title */}
      <View style={styles.listHeaderRow}>
        <Text style={styles.listHeaderTitle}>
          {dialValue.trim() || searchQuery.trim()
            ? "Matching Contacts"
            : "All Contacts"}
        </Text>
        <Text style={styles.listHeaderCount}>
          {filteredContacts.length}{" "}
          {filteredContacts.length === 1 ? "contact" : "contacts"}
        </Text>
      </View>

      {/* Scrollable List of Contacts */}
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.contactListContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={15}
        maxToRenderPerBatch={15}
        windowSize={5}
        ListEmptyComponent={
          dialValue.trim() || searchQuery.trim() ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>
                No saved contacts match &quot;{searchQuery || dialValue}&quot;
              </Text>
              <Text style={styles.emptySub}>
                You can still call this number directly using the dialpad modal
                or save it as a new contact.
              </Text>
              <Pressable
                onPress={() => setAddContactOpen(true)}
                style={styles.addContactCta}
              >
                <UserPlus size={16} color={colors.primary} />
                <Text style={styles.addContactCtaText}>
                  Save as New Contact
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Users size={32} color={colors.onSurfaceVariant} />
              <Text style={styles.emptyTitle}>No Contacts Yet</Text>
              <Text style={styles.emptySub}>
                Add your contacts or tap the dialpad button below to dial a
                number.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              setDialValue(item.phone);
              setDialpadModalVisible(true);
            }}
            style={({ pressed }) => [
              styles.contactCard,
              pressed && { borderColor: colors.primary },
            ]}
          >
            <View style={styles.contactLeft}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.contactName} numberOfLines={1}>
                  {item.name}
                </Text>
                {renderHighlightedPhone(item.phone)}
                {item.company || item.location ? (
                  <Text style={styles.contactMeta} numberOfLines={1}>
                    {[item.company, item.location].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
              </View>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              {item.lastOutcome ? (
                <OutcomeBadge outcome={item.lastOutcome} />
              ) : null}
              <Pressable
                onPress={() => handleCallNumber(item.phone, item)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${item.name}`}
                style={styles.quickCallBtn}
              >
                <Phone
                  size={18}
                  color={colors.onPrimaryContainer}
                  fill={colors.onPrimaryContainer}
                />
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      {/* Floating Keypad FAB when Modal is closed */}
      {!dialpadModalVisible ? (
        <View style={styles.floatingFabWrapper} pointerEvents="box-none">
          <Pressable
            onPress={() => setDialpadModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Open dialer keypad"
            style={({ pressed }) => [
              styles.floatingFab,
              pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] },
            ]}
          >
            <Grid size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      {/* Dialer Dialpad Modal matching screenshot */}
      <Modal
        visible={dialpadModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDialpadModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.backdropDismiss}
            onPress={() => setDialpadModalVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close dialpad"
          />

          <View style={styles.modalSheet}>
            {/* Top Handle Bar */}
            <View style={styles.handleBar} />

            {/* Displayed dialed number row (when digits entered) */}
            {dialValue.length > 0 ? (
              <View style={styles.dialDisplayRow}>
                <Text style={styles.dialDisplayText} numberOfLines={1}>
                  {dialValue}
                </Text>
                <Pressable
                  onPress={handleBackspace}
                  onLongPress={handleClear}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Delete digit"
                  style={({ pressed }) => [
                    styles.backspaceBtn,
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Delete size={22} color={colors.onSurface} />
                </Pressable>
              </View>
            ) : null}

            {/* Subtitle: "They see +91 79656 68310" */}
            {/* <Text style={styles.theySeeText}>They see +91 79656 68310</Text> */}

            {/* 3x4 Clean Borderless Keypad */}
            <View style={styles.keypadGrid}>
              {KEYPAD_KEYS.map((k) => (
                <Pressable
                  key={k.digit}
                  onPress={() => handlePressKey(k.digit)}
                  onLongPress={
                    k.digit === "0" ? handleLongPressZero : undefined
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Key ${k.digit}`}
                  style={({ pressed }) => [
                    styles.dialKey,
                    pressed && { opacity: 0.35 },
                  ]}
                >
                  <Text style={styles.keyDigit}>{k.digit}</Text>
                  {k.letters ? (
                    <Text style={styles.keyLetters}>{k.letters}</Text>
                  ) : null}
                </Pressable>
              ))}
            </View>

            {/* Soft Lavender Pill Call Button */}
            <Pressable
              onPress={() => handleCallNumber()}
              disabled={!dialValue.trim()}
              accessibilityRole="button"
              accessibilityLabel="Call"
              style={({ pressed }) => [
                styles.callPillButton,
                !dialValue.trim() && { opacity: 0.45 },
                pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Phone size={26} color="#FFFFFF" fill="#FFFFFF" />
            </Pressable>

            {/* Vibrant Purple Circle (X) Close Button */}
            <Pressable
              onPress={() => setDialpadModalVisible(false)}
              accessibilityRole="button"
              accessibilityLabel="Close dialpad"
              style={({ pressed }) => [
                styles.closeCircleButton,
                pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] },
              ]}
            >
              <X size={24} color="#FFFFFF" strokeWidth={2.6} />
            </Pressable>
          </View>
        </View>
      </Modal>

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
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {inner}
    </SafeAreaView>
  );
}
