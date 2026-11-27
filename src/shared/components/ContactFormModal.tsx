import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Check, X } from 'lucide-react-native';
import { Contact } from '../types';
import { useCrmStore } from '../store/useCrmStore';
import { getGutters, getTypography, RADII, SHADOWS } from '../theme';

interface ContactFormModalProps {
  visible: boolean;
  onClose: () => void;
  existingContact?: Contact;
  initialPhone?: string;
  onSaved?: (contact: Contact) => void;
}

export function ContactFormModal({
  visible,
  onClose,
  existingContact,
  initialPhone,
  onSaved,
}: ContactFormModalProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const upsertContact = useCrmStore((s) => s.upsertContact);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (existingContact) {
      setName(existingContact.name);
      setPhone(existingContact.phone);
      setCompany(existingContact.company ?? '');
      setLocation(existingContact.location ?? '');
      setTagsRaw(existingContact.tags.join(', '));
      setNotes(existingContact.notes ?? '');
    } else {
      setName('');
      setPhone(initialPhone ?? '+91 ');
      setCompany('');
      setLocation('');
      setTagsRaw('Inbound');
      setNotes('');
    }
  }, [visible, existingContact, initialPhone]);

  const handleSave = () => {
    if (!name.trim() || !phone.trim()) return;
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const saved = upsertContact({
      id: existingContact?.id,
      name,
      phone,
      company,
      location,
      tags,
      notes,
    });
    onSaved?.(saved);
    onClose();
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: 'rgba(17, 24, 39, 0.45)',
          justifyContent: r.isTablet ? 'center' : 'flex-end',
          alignItems: r.isTablet ? 'center' : 'stretch',
        },
        sheet: {
          width: r.isTablet ? Math.min(520, r.width - 48) : '100%',
          maxHeight: r.height * 0.88,
          backgroundColor: colors.surface,
          borderTopLeftRadius: RADII.xl,
          borderTopRightRadius: RADII.xl,
          borderBottomLeftRadius: r.isTablet ? RADII.xl : 0,
          borderBottomRightRadius: r.isTablet ? RADII.xl : 0,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          ...SHADOWS.sheet,
        },
        header: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        title: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        closeBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        body: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          gap: gutters.md,
        },
        fieldGroup: {
          gap: gutters.xs,
        },
        label: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
        input: {
          minHeight: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceDim,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          ...typo.bodyMd,
          color: colors.onSurface,
        },
        monoInput: {
          minHeight: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceDim,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          ...typo.monoMd,
          color: colors.onSurface,
        },
        footer: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
        },
        saveBtn: {
          minHeight: 48,
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.sm,
        },
        saveText: {
          ...typo.labelLg,
          color: colors.onPrimary,
        },
      }),
    [r, colors, gutters, typo],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {existingContact ? 'Edit Contact' : 'Add Contact'}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close contact form"
              style={styles.closeBtn}
            >
              <X size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Contact Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Ananya Iyer"
                placeholderTextColor={colors.onSurfaceVariant}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={colors.onSurfaceVariant}
                style={styles.monoInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Company</Text>
              <TextInput
                value={company}
                onChangeText={setCompany}
                placeholder="Company name (optional)"
                placeholderTextColor={colors.onSurfaceVariant}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                value={location}
                onChangeText={setLocation}
                placeholder="City (optional)"
                placeholderTextColor={colors.onSurfaceVariant}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Tags (comma separated)</Text>
              <TextInput
                value={tagsRaw}
                onChangeText={setTagsRaw}
                placeholder="Enterprise, Q4 Renewal"
                placeholderTextColor={colors.onSurfaceVariant}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Account context"
                placeholderTextColor={colors.onSurfaceVariant}
                multiline
                numberOfLines={3}
                style={[styles.input, { minHeight: 76, textAlignVertical: 'top' }]}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              disabled={!name.trim() || !phone.trim()}
              style={({ pressed }) => [
                styles.saveBtn,
                (!name.trim() || !phone.trim()) && { opacity: 0.5 },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Check size={18} color={colors.onPrimary} />
              <Text style={styles.saveText}>
                {existingContact ? 'Save Changes' : 'Create Contact'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
