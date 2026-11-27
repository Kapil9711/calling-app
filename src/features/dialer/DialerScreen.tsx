import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useResponsive, useTheme } from "react-native-fluid-styles";
import {
  ChevronDown,
  ChevronUp,
  Delete,
  Phone,
  UserPlus,
  Users,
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
  { digit: "1", letters: " " },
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
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [keypadExpanded, setKeypadExpanded] = useState(true);

  useEffect(() => {
    if (prefillPhone) {
      setDialValue(prefillPhone);
      setDebouncedDialValue(prefillPhone);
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

  // Instantaneous O(log N) binary search filter using debounced input
  const filteredContacts = useMemo<Contact[]>(() => {
    const rawDigits = normalizeDigits(debouncedDialValue);
    const query = debouncedDialValue.trim().toLowerCase();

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
          paddingBottom: keypadExpanded
            ? 380 + insets.bottom
            : 170 + insets.bottom,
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
        // Fixed Bottom Modal / Keypad Sheet (NOT covered by bottom tab bar)
        bottomDialerModal: {
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: colors.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderTopWidth: 1,
          borderColor: colors.outlineVariant,
          paddingHorizontal: gutters.lg,
          paddingTop: 8,
          paddingBottom: sheetContentBottomPadding,
          alignItems: "center",
          ...SHADOWS.md,
        },
        handleRow: {
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: gutters.xs,
          marginBottom: 4,
        },
        handleBar: {
          width: 36,
          height: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.outlineVariant,
        },
        toggleBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        toggleBtnText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 11,
          fontWeight: "600",
        },
        // Number Display inside the Modal
        modalNumberRow: {
          width: "100%",
          maxWidth: 320,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 44,
          paddingHorizontal: 4,
          marginBottom: 8,
        },
        modalNumberCol: {
          flex: 1,
          minWidth: 0,
          justifyContent: "center",
          alignItems: "center",
        },
        modalLineLabel: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        },
        modalDialText: {
          ...typo.headlineMd,
          fontFamily: "SourceCodePro_500Medium",
          color: colors.onSurface,
          fontVariant: ["tabular-nums"],
          fontSize: 22,
          fontWeight: "700",
        },
        modalPlaceholderText: {
          ...typo.titleMd,
          color: colors.onSurfaceVariant,
        },
        backspaceBtn: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          backgroundColor: isDark ? "#374151" : "#F3F4F6",
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
          marginLeft: gutters.sm,
        },
        // 3x4 Keypad Grid
        keypadGrid: {
          width: "100%",
          maxWidth: 320,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          rowGap: 8,
        },
        dialKey: {
          width: "30%",
          height: 46,
          borderRadius: 14,
          backgroundColor: isDark ? "#374151" : "#F3F4F6",
          borderWidth: 1,
          borderColor: isDark ? "#4B5563" : "#E5E7EB",
          alignItems: "center",
          justifyContent: "center",
        },
        keyDigit: {
          ...typo.headlineMd,
          color: colors.onSurface,
          fontWeight: "700",
          fontSize: 19,
          lineHeight: 21,
          fontVariant: ["tabular-nums"],
        },
        keyLetters: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 9,
          letterSpacing: 1.2,
          marginTop: 1,
        },
        // Call Button Action Row
        actionRow: {
          width: "100%",
          maxWidth: 320,
          marginTop: 10,
        },
        callButton: {
          width: "100%",
          minHeight: 48,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: gutters.sm,
          ...SHADOWS.md,
        },
        callButtonText: {
          ...typo.titleMd,
          color: colors.onPrimary,
          fontWeight: "700",
          fontSize: 15,
        },
      }),
    [
      colors,
      typo,
      gutters,
      isDark,
      insets.bottom,
      keypadExpanded,
      sheetContentBottomPadding,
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

      {/* Contact List Section Title */}
      <View style={styles.listHeaderRow}>
        <Text style={styles.listHeaderTitle}>
          {dialValue.trim() ? "Matching Contacts" : "All Contacts"}
        </Text>
        <Text style={styles.listHeaderCount}>
          {filteredContacts.length}{" "}
          {filteredContacts.length === 1 ? "contact" : "contacts"}
        </Text>
      </View>

      {/* Scrollable List of Contacts (Above Fixed Bottom Modal) */}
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
          dialValue.trim() ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>
                No saved contacts match &quot;{dialValue}&quot;
              </Text>
              <Text style={styles.emptySub}>
                You can still call this number directly using the dialer below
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
                Add your contacts or type a phone number on the dialer keypad
                below.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              setDialValue(item.phone);
              handleCallNumber(item.phone, item);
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

      {/* Fixed Bottom Modal / Keypad Sheet (Placed Above Bottom Tab Bar) */}
      <View style={styles.bottomDialerModal}>
        {/* Modal Handle & Collapse Toggle */}
        <View style={styles.handleRow}>
          <View style={{ width: 40 }} />
          <View style={styles.handleBar} />
          <Pressable
            onPress={() => setKeypadExpanded((prev) => !prev)}
            hitSlop={8}
            style={styles.toggleBtn}
            accessibilityRole="button"
            accessibilityLabel={
              keypadExpanded ? "Collapse keypad" : "Expand keypad"
            }
          >
            <Text style={styles.toggleBtnText}>
              {keypadExpanded ? "Hide" : "Show"}
            </Text>
            {keypadExpanded ? (
              <ChevronDown size={14} color={colors.onSurfaceVariant} />
            ) : (
              <ChevronUp size={14} color={colors.onSurfaceVariant} />
            )}
          </Pressable>
        </View>

        {/* Number Display Row inside the Modal */}
        <View style={styles.modalNumberRow}>
          <View style={styles.modalNumberCol}>
            {dialValue.trim() ? (
              <Text style={styles.modalDialText} numberOfLines={1}>
                {dialValue}
              </Text>
            ) : (
              <Text style={styles.modalPlaceholderText} numberOfLines={1}>
                Dial a number...
              </Text>
            )}
          </View>

          {dialValue.length > 0 ? (
            <Pressable
              onPress={handleBackspace}
              onLongPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Delete last digit or clear all"
              style={({ pressed }) => [
                styles.backspaceBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Delete size={20} color={colors.onSurface} />
            </Pressable>
          ) : null}
        </View>

        {/* 3x4 Keypad Grid */}
        {keypadExpanded ? (
          <View style={styles.keypadGrid}>
            {KEYPAD_KEYS.map((k) => (
              <Pressable
                key={k.digit}
                onPress={() => handlePressKey(k.digit)}
                onLongPress={k.digit === "0" ? handleLongPressZero : undefined}
                accessibilityRole="button"
                accessibilityLabel={`Key ${k.digit}`}
                style={({ pressed }) => [
                  styles.dialKey,
                  pressed && {
                    backgroundColor: colors.primaryContainer,
                    transform: [{ scale: 0.94 }],
                  },
                ]}
              >
                <Text style={styles.keyDigit}>{k.digit}</Text>
                {k.letters ? (
                  <Text style={styles.keyLetters}>{k.letters}</Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Call Button Action Row */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => handleCallNumber()}
            disabled={!dialValue.trim()}
            accessibilityRole="button"
            accessibilityLabel="Call Number"
            style={({ pressed }) => [
              styles.callButton,
              !dialValue.trim() && { opacity: 0.5 },
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Phone size={18} color={colors.onPrimary} fill={colors.onPrimary} />
            <Text style={styles.callButtonText}>
              {dialValue.trim() ? `Call ${dialValue}` : "Enter a number"}
            </Text>
          </Pressable>
        </View>
      </View>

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
