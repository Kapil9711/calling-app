import React, { useCallback, useEffect, useMemo, useState } from "react";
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
} from "react-native";
import { useResponsive, useTheme } from "react-native-fluid-styles";
import {
  Ban,
  Bell,
  Calendar,
  CalendarClock,
  Check,
  CircleDollarSign,
  Clock,
  Disc,
  FileAudio,
  MapPinOff,
  MinusCircle,
  MoreHorizontal,
  PhoneForwarded,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  Plus,
  RotateCw,
  ThumbsDown,
  ThumbsUp,
  Voicemail,
  X,
} from "lucide-react-native";
import { isAutoDoneOutcome, OutcomeType, ReminderPreset } from "../types";
import { useCrmStore } from "../store/useCrmStore";
import { getGutters, getTypography, RADII, SHADOWS } from "../theme";
import {
  formatDuration,
  formatTimelineTimestamp,
  getInitials,
} from "../utils/formatters";
import { CallManager } from "../../modules/callManager";
import { AudioPlayerCard } from "./AudioPlayerCard";

const OUTCOME_OPTIONS: {
  value: OutcomeType;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { value: "Interested", Icon: ThumbsUp },
  { value: "Not interested", Icon: ThumbsDown },
  { value: "Callback", Icon: PhoneForwarded },
  { value: "Sale", Icon: CircleDollarSign },
  { value: "Follow up", Icon: CalendarClock },
  { value: "Voicemail", Icon: Voicemail },
  { value: "Busy", Icon: PhoneOff },
  { value: "No answer", Icon: PhoneMissed },
  { value: "Wrong number", Icon: MapPinOff },
  { value: "DNC", Icon: MinusCircle },
  { value: "Block", Icon: Ban },
  { value: "Other", Icon: MoreHorizontal },
];

const REMINDER_PRESETS: ReminderPreset[] = [
  "In 1 hour",
  "This evening, 6:00 PM",
  "Tomorrow, 10:00 AM",
  "Pick a time",
];

export function DispositionModal() {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const pendingDisposition = useCrmStore((s) => s.pendingDisposition);
  const closeDisposition = useCrmStore((s) => s.closeDisposition);
  const saveDisposition = useCrmStore((s) => s.saveDisposition);
  const contacts = useCrmStore((s) => s.contacts);
  const findContactByPhone = useCrmStore((s) => s.findContactByPhone);

  const [outcome, setOutcome] = useState<OutcomeType>("Follow up");
  const [markAsDone, setMarkAsDone] = useState(false);
  const [remindCallback, setRemindCallback] = useState(true);
  const [reminderPreset, setReminderPreset] = useState<ReminderPreset>(
    "This evening, 6:00 PM",
  );
  const [customReminderLabel, setCustomReminderLabel] =
    useState("Tomorrow, 2:00 PM");
  const [customDateTime, setCustomDateTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    if (d.getTime() <= Date.now()) {
      d.setDate(d.getDate() + 1);
    }
    return d;
  });
  const [remindTenMinBefore, setRemindTenMinBefore] = useState(true);
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [contactName, setContactName] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [callNotes, setCallNotes] = useState("");
  const [recordingPath, setRecordingPath] = useState<string | null>(null);
  const [isScanningRecording, setIsScanningRecording] = useState(false);

  const scanForRecording = useCallback(
    async (phoneNum: string, timestamp: number) => {
      if (!CallManager.isAvailable() || !phoneNum || phoneNum === "Unknown")
        return;
      setIsScanningRecording(true);
      try {
        const found = await CallManager.findDeviceRecording(
          phoneNum,
          timestamp,
        );
        if (found) {
          setRecordingPath(found);
        }
      } catch (_e) {
      } finally {
        setIsScanningRecording(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!pendingDisposition) return;
    const initialOutcome = pendingDisposition.initialOutcome || "Follow up";
    setOutcome(initialOutcome);
    if (isAutoDoneOutcome(initialOutcome)) {
      setRemindCallback(false);
      setMarkAsDone(true);
    } else {
      setRemindCallback(true);
      setMarkAsDone(false);
    }
    setReminderPreset("This evening, 6:00 PM");
    setCustomReminderLabel("Tomorrow, 2:00 PM");
    const evening = new Date();
    evening.setHours(18, 0, 0, 0);
    if (evening.getTime() <= Date.now()) {
      evening.setDate(evening.getDate() + 1);
    }
    setCustomDateTime(evening);
    setRemindTenMinBefore(true);

    // Resolve name from contact list if pendingDisposition.contactName is empty
    const matchedContact =
      (pendingDisposition.contactId
        ? contacts.find((c) => c.id === pendingDisposition.contactId)
        : undefined) ?? findContactByPhone(pendingDisposition.phone);
    const resolvedName =
      pendingDisposition.contactName || matchedContact?.name || "";

    setNote((prev) => prev || pendingDisposition.initialNote || "");
    setPhone((prev) =>
      pendingDisposition.phone !== "Unknown"
        ? pendingDisposition.phone
        : prev || "",
    );
    setContactName((prev) => resolvedName || prev || "");
    setTags(
      pendingDisposition.initialTags.length > 0
        ? pendingDisposition.initialTags
        : ["Enterprise"],
    );
    setTagDraft("");
    setCallNotes((prev) => prev || pendingDisposition.initialNote || "");
    setRecordingPath(pendingDisposition.recordingPath || null);

    // Auto-scan for phone dialer recording (Samsung, device storage)
    if (
      !pendingDisposition.recordingPath &&
      pendingDisposition.durationSeconds > 0
    ) {
      void scanForRecording(
        pendingDisposition.phone,
        pendingDisposition.timestamp,
      );
      const timer = setTimeout(() => {
        void scanForRecording(
          pendingDisposition.phone,
          pendingDisposition.timestamp,
        );
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [pendingDisposition, scanForRecording, contacts, findContactByPhone]);

  const handleOutcomeSelect = useCallback((val: OutcomeType) => {
    setOutcome(val);
    if (isAutoDoneOutcome(val)) {
      setRemindCallback(false);
      setMarkAsDone(true);
    } else if (val === "Callback" || val === "Follow up") {
      setRemindCallback(true);
      setMarkAsDone(false);
    }
  }, []);

  const handleToggleMarkAsDone = useCallback(() => {
    setMarkAsDone((prev) => {
      const next = !prev;
      if (next) {
        setRemindCallback(false);
      }
      return next;
    });
  }, []);

  const handleToggleRemindCallback = useCallback(() => {
    setRemindCallback((prev) => {
      const next = !prev;
      if (next) {
        setMarkAsDone(false);
      }
      return next;
    });
  }, []);

  const handlePhoneChange = useCallback(
    (newPhone: string) => {
      setPhone(newPhone);
      if (!contactName.trim() && newPhone.trim().length >= 7) {
        const matched = findContactByPhone(newPhone);
        if (matched?.name) {
          setContactName(matched.name);
        }
      }
    },
    [contactName, findContactByPhone],
  );

  const handleSelectPreset = (preset: ReminderPreset) => {
    setReminderPreset(preset);
    const now = new Date();
    if (preset === "In 1 hour") {
      setCustomDateTime(new Date(now.getTime() + 60 * 60 * 1000));
    } else if (preset === "This evening, 6:00 PM") {
      const target = new Date(now);
      target.setHours(18, 0, 0, 0);
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }
      setCustomDateTime(target);
    } else if (preset === "Tomorrow, 10:00 AM") {
      const target = new Date(now);
      target.setDate(target.getDate() + 1);
      target.setHours(10, 0, 0, 0);
      setCustomDateTime(target);
    }
  };

  const formatRelativeTime = (targetDate: Date) => {
    const diffMs = targetDate.getTime() - Date.now();
    if (diffMs <= 0) return "Due now";
    const diffMins = Math.round(diffMs / (60 * 1000));
    if (diffMins < 60) return `In ${diffMins}m`;
    const diffHours = Math.floor(diffMins / 60);
    const remMins = diffMins % 60;
    if (diffHours < 24) {
      return remMins > 0 ? `In ${diffHours}h ${remMins}m` : `In ${diffHours}h`;
    }
    const diffDays = Math.floor(diffHours / 24);
    const remHours = diffHours % 24;
    return remHours > 0 ? `In ${diffDays}d ${remHours}h` : `In ${diffDays}d`;
  };

  const handleOpenDatePicker = async () => {
    const res = await CallManager.showDatePicker(customDateTime.getTime());
    if (res) {
      setReminderPreset("Pick a time");
      setCustomDateTime((prev) => {
        const next = new Date(prev);
        next.setFullYear(res.year, res.month, res.day);
        return next;
      });
    }
  };

  const handleOpenTimePicker = async () => {
    const res = await CallManager.showTimePicker(
      customDateTime.getTime(),
      false,
    );
    if (res) {
      setReminderPreset("Pick a time");
      setCustomDateTime((prev) => {
        const next = new Date(prev);
        next.setHours(res.hour, res.minute, 0, 0);
        return next;
      });
    }
  };

  const handleQuickDate = (daysOffset: number) => {
    setReminderPreset("Pick a time");
    setCustomDateTime((prev) => {
      const now = new Date();
      const next = new Date(now);
      next.setDate(now.getDate() + daysOffset);
      next.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
      return next;
    });
  };

  const handleQuickTime = (hour: number, minute: number) => {
    setReminderPreset("Pick a time");
    setCustomDateTime((prev) => {
      const next = new Date(prev);
      next.setHours(hour, minute, 0, 0);
      return next;
    });
  };

  const handleAddTag = () => {
    const trimmed = tagDraft.trim();
    if (!trimmed) return;
    if (!tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagDraft("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSave = () => {
    const formattedDate =
      customDateTime.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }) +
      ", " +
      customDateTime.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

    saveDisposition({
      outcome,
      remindCallback,
      reminderPreset,
      customReminderLabel: formattedDate,
      customReminderTimestamp: customDateTime.getTime(),
      remindTenMinBefore,
      note,
      phone,
      contactName,
      tags,
      callNotes,
      recordingPath: recordingPath || pendingDisposition?.recordingPath || null,
      markAsDone,
    });
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: "rgba(17, 24, 39, 0.48)",
          justifyContent: r.isTablet ? "center" : "flex-end",
          alignItems: r.isTablet ? "center" : "stretch",
        },
        sheet: {
          width: r.isTablet ? Math.min(560, r.width - 48) : "100%",
          maxHeight: r.isTablet ? r.height * 0.9 : r.height * 0.92,
          backgroundColor: colors.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: r.isTablet ? 28 : 0,
          borderBottomRightRadius: r.isTablet ? 28 : 0,
          borderTopWidth: 1,
          borderWidth: r.isTablet ? 1 : 0,
          borderColor: colors.outlineVariant,
          overflow: "hidden",
          ...SHADOWS.sheet,
        },
        handleRow: {
          alignItems: "center",
          paddingTop: gutters.md,
          paddingBottom: gutters.xs,
        },
        handleBar: {
          width: 40,
          height: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.outlineVariant,
        },
        header: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: gutters.md,
        },
        headerAvatar: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        },
        headerAvatarText: {
          ...typo.titleSm,
          color: colors.onPrimaryContainer,
          fontWeight: "700",
        },
        headerTitle: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        headerSub: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
        },
        headerMetaRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.xs,
          marginTop: 3,
        },
        directionMiniBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          paddingHorizontal: 6,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        directionMiniText: {
          ...typo.labelSm,
          fontSize: 10,
          fontWeight: "700",
        },
        // Phone Dialer Recording Card
        recordingCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: gutters.sm,
        },
        recordingHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        recordingHeaderLeft: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.xs,
        },
        recordingTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: "700",
        },
        recordingBadge: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        recordingBadgeText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 10,
          fontWeight: "600",
        },
        recordingSearchCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: gutters.sm,
        },
        recordingSearchText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontSize: 12,
        },
        rescanBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: gutters.sm,
          paddingVertical: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        rescanText: {
          ...typo.labelSm,
          color: colors.primary,
          fontSize: 11,
          fontWeight: "600",
        },
        // Scheduled Next Call Preview Card
        nextCallPreviewCard: {
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: colors.primary,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: 6,
          marginTop: gutters.xs,
        },
        nextCallHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        nextCallTitle: {
          ...typo.titleSm,
          color: colors.primary,
          fontWeight: "700",
        },
        nextCallBadge: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        nextCallBadgeText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 11,
          fontWeight: "700",
        },
        nextCallTimeValue: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: "700",
          fontSize: 16,
        },
        nextCallMetaRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          marginTop: 2,
        },
        nextCallMetaText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontSize: 12,
        },
        nextCallNoteRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          marginTop: 4,
          paddingTop: 4,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
        },
        nextCallNoteLabel: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontWeight: "700",
        },
        nextCallNoteText: {
          ...typo.bodySm,
          color: colors.onSurface,
          flex: 1,
        },
        closeBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
        },
        scrollBody: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          gap: gutters.xl,
        },
        section: {
          gap: gutters.sm,
        },
        sectionLabelUpper: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: "uppercase",
          letterSpacing: 0.8,
        },
        outcomeGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: gutters.sm,
        },
        outcomePill: {
          width: "48.5%",
          minHeight: 44,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          borderRadius: RADII.full,
          borderWidth: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: gutters.xs,
        },
        outcomePillInner: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.sm,
          flexShrink: 1,
        },
        outcomeLabel: {
          ...typo.labelMd,
          flexShrink: 1,
        },
        markDoneCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.sm,
        },
        donePillBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: colors.successContainer,
        },
        donePillText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
          fontSize: 10,
          fontWeight: "700",
        },
        reminderCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.md,
        },
        checkboxRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.sm,
          minHeight: 28,
        },
        checkboxBox: {
          width: 20,
          height: 20,
          borderRadius: RADII.sm,
          borderWidth: 1.5,
          alignItems: "center",
          justifyContent: "center",
        },
        checkboxBoxSm: {
          width: 18,
          height: 18,
          borderRadius: RADII.sm,
          borderWidth: 1.5,
          alignItems: "center",
          justifyContent: "center",
        },
        reminderTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        reminderSubText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
        },
        presetsWrap: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: gutters.xs,
        },
        presetChip: {
          minHeight: 36,
          paddingHorizontal: gutters.md,
          paddingVertical: 6,
          borderRadius: RADII.full,
          borderWidth: 1,
          alignItems: "center",
          justifyContent: "center",
        },
        presetText: {
          ...typo.labelMd,
        },
        pickerContainer: {
          gap: gutters.sm,
          marginTop: 2,
        },
        pickerRow: {
          flexDirection: "row",
          gap: gutters.sm,
        },
        pickerBtn: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.sm,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          backgroundColor: colors.surface,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        pickerBtnCol: {
          flex: 1,
          minWidth: 0,
        },
        pickerBtnLabel: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        },
        pickerBtnValue: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontWeight: "600",
        },
        quickChipsWrap: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
        },
        quickChip: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 5,
          backgroundColor: colors.surface,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        quickChipText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 11,
        },
        formSection: {
          gap: gutters.md,
        },
        fieldGroup: {
          gap: gutters.xs,
        },
        fieldLabel: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
        input: {
          minHeight: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surface,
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
          backgroundColor: colors.surface,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          ...typo.monoSm,
          color: colors.onSurface,
        },
        twoColRow: {
          flexDirection: "row",
          gap: gutters.sm,
        },
        twoColItem: {
          flex: 1,
        },
        tagsRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: gutters.xs,
          marginBottom: 4,
        },
        tagChip: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.xs,
          paddingHorizontal: gutters.md,
          paddingVertical: 6,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
        },
        tagText: {
          ...typo.labelMd,
          color: colors.onPrimaryContainer,
        },
        tagInputRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: gutters.xs,
        },
        addTagBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceDim,
          alignItems: "center",
          justifyContent: "center",
        },
        textArea: {
          minHeight: 72,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surface,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          ...typo.bodyMd,
          color: colors.onSurface,
          textAlignVertical: "top",
        },
        footer: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          alignItems: "center",
          gap: gutters.sm,
        },
        saveBtn: {
          minHeight: 48,
          width: "100%",
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: gutters.sm,
          ...SHADOWS.md,
        },
        saveBtnText: {
          ...typo.labelLg,
          color: colors.onPrimary,
        },
        skipBtn: {
          minHeight: 36,
          paddingHorizontal: gutters.lg,
          alignItems: "center",
          justifyContent: "center",
        },
        skipText: {
          ...typo.labelMd,
          color: colors.onSurfaceVariant,
        },
      }),
    [r, colors, gutters, typo],
  );

  if (!pendingDisposition) return null;

  return (
    <Modal
      visible={!!pendingDisposition}
      transparent
      animationType="slide"
      onRequestClose={closeDisposition}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.handleRow}>
            <View style={styles.handleBar} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarText}>
                {getInitials(
                  contactName ||
                    (phone && phone !== "Unknown" ? phone : "") ||
                    "Call",
                )}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {contactName ||
                  (phone && phone !== "Unknown" ? phone : "Call Disposition")}
              </Text>
              <View style={styles.headerMetaRow}>
                <View
                  style={[
                    styles.directionMiniBadge,
                    {
                      backgroundColor:
                        pendingDisposition.direction === "incoming"
                          ? colors.successContainer
                          : pendingDisposition.direction === "missed"
                            ? colors.errorContainer
                            : colors.primaryContainer,
                    },
                  ]}
                >
                  {pendingDisposition.direction === "incoming" ? (
                    <PhoneIncoming
                      size={11}
                      color={colors.onSuccessContainer}
                    />
                  ) : pendingDisposition.direction === "missed" ? (
                    <PhoneMissed size={11} color={colors.onErrorContainer} />
                  ) : (
                    <PhoneOutgoing
                      size={11}
                      color={colors.onPrimaryContainer}
                    />
                  )}
                  <Text
                    style={[
                      styles.directionMiniText,
                      {
                        color:
                          pendingDisposition.direction === "incoming"
                            ? colors.onSuccessContainer
                            : pendingDisposition.direction === "missed"
                              ? colors.onErrorContainer
                              : colors.onPrimaryContainer,
                      },
                    ]}
                  >
                    {pendingDisposition.direction === "incoming"
                      ? "Incoming"
                      : pendingDisposition.direction === "missed"
                        ? "Missed"
                        : "Outgoing"}
                  </Text>
                </View>
                <Text style={styles.headerSub}>
                  {phone && phone !== "Unknown"
                    ? phone
                    : pendingDisposition.phone}{" "}
                  · {formatDuration(pendingDisposition.durationSeconds)}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={closeDisposition}
              accessibilityRole="button"
              accessibilityLabel="Close disposition modal"
              style={styles.closeBtn}
            >
              <X size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Phone Dialer Call Recording Player */}
            {recordingPath ? (
              <View style={styles.recordingCard}>
                <View style={styles.recordingHeader}>
                  <View style={styles.recordingHeaderLeft}>
                    <Disc size={16} color={colors.primary} />
                    <Text style={styles.recordingTitle}>
                      Phone Call Recording
                    </Text>
                  </View>
                  <View style={styles.recordingBadge}>
                    <Text style={styles.recordingBadgeText}>Phone Dialer</Text>
                  </View>
                </View>
                <AudioPlayerCard
                  durationSeconds={Math.max(
                    1,
                    pendingDisposition.durationSeconds,
                  )}
                  audioUri={recordingPath}
                />
              </View>
            ) : pendingDisposition.durationSeconds > 0 ? (
              <View style={styles.recordingSearchCard}>
                <View style={styles.recordingHeaderLeft}>
                  <FileAudio size={16} color={colors.onSurfaceVariant} />
                  {/* <Text style={styles.recordingSearchText}>
                    {isScanningRecording
                      ? 'Scanning phone dialer recordings...'
                      : 'Recorded via phone dialer (Samsung etc.)'}
                  </Text> */}
                </View>
                <Pressable
                  onPress={() =>
                    scanForRecording(
                      phone || pendingDisposition.phone,
                      pendingDisposition.timestamp,
                    )
                  }
                  style={styles.rescanBtn}
                  disabled={isScanningRecording}
                >
                  <RotateCw size={13} color={colors.primary} />
                  <Text style={styles.rescanText}>
                    {isScanningRecording
                      ? "Scanning..."
                      : "Check Phone Recording"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {/* OUTCOME 2-Column Pill Grid */}
            <View style={styles.section}>
              <Text style={styles.sectionLabelUpper}>OUTCOME</Text>
              <View style={styles.outcomeGrid}>
                {OUTCOME_OPTIONS.map(({ value, Icon }) => {
                  const selected = outcome === value;
                  return (
                    <Pressable
                      key={value}
                      onPress={() => handleOutcomeSelect(value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.outcomePill,
                        {
                          backgroundColor: selected
                            ? colors.primaryContainer
                            : colors.surface,
                          borderColor: selected
                            ? colors.primary
                            : colors.outlineVariant,
                        },
                      ]}
                    >
                      <View style={styles.outcomePillInner}>
                        <Icon
                          size={17}
                          color={
                            selected
                              ? colors.onPrimaryContainer
                              : colors.onSurfaceVariant
                          }
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.outcomeLabel,
                            {
                              color: selected
                                ? colors.onPrimaryContainer
                                : colors.onSurface,
                            },
                          ]}
                        >
                          {value}
                        </Text>
                      </View>
                      {selected ? (
                        <Check size={15} color={colors.onPrimaryContainer} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Mark as Done Option */}
            <View
              style={[
                styles.markDoneCard,
                markAsDone && {
                  borderColor: colors.primary,
                  backgroundColor: colors.primaryContainer,
                },
              ]}
            >
              <Pressable
                onPress={handleToggleMarkAsDone}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: markAsDone }}
                style={styles.checkboxRow}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    {
                      backgroundColor: markAsDone
                        ? colors.primary
                        : colors.surface,
                      borderColor: markAsDone
                        ? colors.primary
                        : colors.outline,
                    },
                  ]}
                >
                  {markAsDone ? (
                    <Check size={14} color={colors.onPrimary} />
                  ) : null}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text
                      style={[
                        styles.reminderTitle,
                        markAsDone && {
                          color: colors.onPrimaryContainer,
                          fontWeight: "700",
                        },
                      ]}
                    >
                      Mark as Done
                    </Text>
                    {markAsDone ? (
                      <View style={styles.donePillBadge}>
                        <Check size={10} color={colors.onSuccessContainer} />
                        <Text style={styles.donePillText}>Completed</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.reminderSubText,
                      markAsDone && { color: colors.onPrimaryContainer },
                    ]}
                  >
                    {markAsDone
                      ? "Call disposition and any previous reminders will be marked as finished"
                      : "Mark this call log as completed with no further callback required"}
                  </Text>
                </View>
              </Pressable>
            </View>

            {/* Callback Reminder Block */}
            <View
              style={[
                styles.reminderCard,
                isAutoDoneOutcome(outcome) && {
                  borderColor: colors.outlineVariant,
                  backgroundColor: colors.surfaceDim,
                },
              ]}
            >
              <Pressable
                onPress={handleToggleRemindCallback}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remindCallback }}
                style={styles.checkboxRow}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    {
                      backgroundColor: remindCallback
                        ? colors.primary
                        : colors.surface,
                      borderColor: remindCallback
                        ? colors.primary
                        : colors.outline,
                    },
                  ]}
                >
                  {remindCallback ? (
                    <Check size={14} color={colors.onPrimary} />
                  ) : null}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.reminderTitle}>
                    Remind me to call back
                  </Text>
                  {isAutoDoneOutcome(outcome) && !remindCallback && (
                    <Text
                      style={[
                        styles.reminderSubText,
                        {
                          color: colors.onSuccessContainer,
                          fontWeight: "600",
                          marginTop: 2,
                        },
                      ]}
                    >
                      ✓ {outcome} will automatically be marked as Done
                    </Text>
                  )}
                </View>
              </Pressable>

              {remindCallback ? (
                <>
                  <View style={styles.presetsWrap}>
                    {REMINDER_PRESETS.map((preset) => {
                      const active = reminderPreset === preset;
                      return (
                        <Pressable
                          key={preset}
                          onPress={() => handleSelectPreset(preset)}
                          style={[
                            styles.presetChip,
                            {
                              backgroundColor: active
                                ? colors.primaryContainer
                                : colors.surface,
                              borderColor: active
                                ? colors.primary
                                : colors.outlineVariant,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.presetText,
                              {
                                color: active
                                  ? colors.onPrimaryContainer
                                  : colors.onSurfaceVariant,
                              },
                            ]}
                          >
                            {preset}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {reminderPreset === "Pick a time" ? (
                    <View style={styles.pickerContainer}>
                      <View style={styles.pickerRow}>
                        <Pressable
                          onPress={() => {
                            void handleOpenDatePicker();
                          }}
                          style={styles.pickerBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Select reminder date"
                        >
                          <Calendar size={18} color={colors.primary} />
                          <View style={styles.pickerBtnCol}>
                            <Text style={styles.pickerBtnLabel}>Date</Text>
                            <Text
                              style={styles.pickerBtnValue}
                              numberOfLines={1}
                            >
                              {customDateTime.toLocaleDateString(undefined, {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </Text>
                          </View>
                        </Pressable>

                        <Pressable
                          onPress={() => {
                            void handleOpenTimePicker();
                          }}
                          style={styles.pickerBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Select reminder time"
                        >
                          <Clock size={18} color={colors.primary} />
                          <View style={styles.pickerBtnCol}>
                            <Text style={styles.pickerBtnLabel}>Time</Text>
                            <Text
                              style={styles.pickerBtnValue}
                              numberOfLines={1}
                            >
                              {customDateTime.toLocaleTimeString(undefined, {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </Text>
                          </View>
                        </Pressable>
                      </View>

                      {/* Quick Date Presets */}
                      <View style={styles.quickChipsWrap}>
                        {[
                          { label: "Today", days: 0 },
                          { label: "Tomorrow", days: 1 },
                          { label: "+2 Days", days: 2 },
                          { label: "Next Week", days: 7 },
                        ].map((q) => (
                          <Pressable
                            key={q.label}
                            onPress={() => handleQuickDate(q.days)}
                            style={styles.quickChip}
                          >
                            <Text style={styles.quickChipText}>{q.label}</Text>
                          </Pressable>
                        ))}
                      </View>

                      {/* Quick Time Presets */}
                      <View style={styles.quickChipsWrap}>
                        {[
                          { label: "10:00 AM", h: 10, m: 0 },
                          { label: "02:00 PM", h: 14, m: 0 },
                          { label: "05:00 PM", h: 17, m: 0 },
                          { label: "07:30 PM", h: 19, m: 30 },
                        ].map((q) => (
                          <Pressable
                            key={q.label}
                            onPress={() => handleQuickTime(q.h, q.m)}
                            style={styles.quickChip}
                          >
                            <Text style={styles.quickChipText}>{q.label}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {/* Scheduled Next Call Preview Card */}
                  <View style={styles.nextCallPreviewCard}>
                    <View style={styles.nextCallHeader}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <CalendarClock size={16} color={colors.primary} />
                        <Text style={styles.nextCallTitle}>
                          Scheduled Next Call
                        </Text>
                      </View>
                      <View style={styles.nextCallBadge}>
                        <Text style={styles.nextCallBadgeText}>
                          {formatRelativeTime(customDateTime)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.nextCallTimeValue}>
                      {customDateTime.toLocaleDateString(undefined, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      at{" "}
                      {customDateTime.toLocaleTimeString(undefined, {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </Text>
                    <View style={styles.nextCallMetaRow}>
                      <Bell size={13} color={colors.onSurfaceVariant} />
                      <Text style={styles.nextCallMetaText}>
                        {remindTenMinBefore
                          ? "Reminder alarm scheduled 10 min prior"
                          : "Reminder alarm scheduled at call time"}
                      </Text>
                    </View>
                    {note.trim() ? (
                      <View style={styles.nextCallNoteRow}>
                        <Text style={styles.nextCallNoteLabel}>Agenda: </Text>
                        <Text style={styles.nextCallNoteText} numberOfLines={2}>
                          {note.trim()}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={() => setRemindTenMinBefore((prev) => !prev)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: remindTenMinBefore }}
                    style={styles.checkboxRow}
                  >
                    <View
                      style={[
                        styles.checkboxBoxSm,
                        {
                          backgroundColor: remindTenMinBefore
                            ? colors.primary
                            : colors.surface,
                          borderColor: remindTenMinBefore
                            ? colors.primary
                            : colors.outline,
                        },
                      ]}
                    >
                      {remindTenMinBefore ? (
                        <Check size={12} color={colors.onPrimary} />
                      ) : null}
                    </View>
                    <Text style={styles.reminderSubText}>
                      Also remind me 10 min before
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            {/* Form Inputs */}
            <View style={styles.formSection}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Note</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="What to say when you call"
                  placeholderTextColor={colors.onSurfaceVariant}
                  style={styles.input}
                />
              </View>

              <View style={styles.twoColRow}>
                <View style={[styles.fieldGroup, styles.twoColItem]}>
                  <Text style={styles.fieldLabel}>Contact Phone</Text>
                  <TextInput
                    value={phone}
                    onChangeText={handlePhoneChange}
                    keyboardType="phone-pad"
                    placeholder="Phone number"
                    placeholderTextColor={colors.onSurfaceVariant}
                    style={styles.monoInput}
                  />
                </View>

                <View style={[styles.fieldGroup, styles.twoColItem]}>
                  <Text style={styles.fieldLabel}>Contact Name</Text>
                  <TextInput
                    value={contactName}
                    onChangeText={setContactName}
                    placeholder="Contact name"
                    placeholderTextColor={colors.onSurfaceVariant}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Tags</Text>
                {tags.length > 0 ? (
                  <View style={styles.tagsRow}>
                    {tags.map((tag) => (
                      <View key={tag} style={styles.tagChip}>
                        <Text style={styles.tagText}>{tag}</Text>
                        <Pressable
                          onPress={() => handleRemoveTag(tag)}
                          hitSlop={8}
                          accessibilityLabel={`Remove ${tag} tag`}
                        >
                          <X size={14} color={colors.onPrimaryContainer} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}
                <View style={styles.tagInputRow}>
                  <TextInput
                    value={tagDraft}
                    onChangeText={setTagDraft}
                    onSubmitEditing={handleAddTag}
                    returnKeyType="done"
                    placeholder="Add a tag..."
                    placeholderTextColor={colors.onSurfaceVariant}
                    style={[styles.input, { flex: 1 }]}
                  />
                  <Pressable
                    onPress={handleAddTag}
                    accessibilityRole="button"
                    accessibilityLabel="Add tag"
                    style={styles.addTagBtn}
                  >
                    <Plus size={18} color={colors.onSurface} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Call Notes</Text>
                <TextInput
                  value={callNotes}
                  onChangeText={setCallNotes}
                  multiline
                  numberOfLines={3}
                  placeholder="Anything the next person should know"
                  placeholderTextColor={colors.onSurfaceVariant}
                  style={styles.textArea}
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveBtn,
                markAsDone && {
                  backgroundColor: colors.success ?? colors.primary,
                },
                pressed && { opacity: 0.92 },
              ]}
            >
              <Check size={18} color={colors.onPrimary} />
              <Text style={styles.saveBtnText}>
                {markAsDone ? "Save & Mark as Done" : "Save disposition"}
              </Text>
            </Pressable>
            <Pressable onPress={closeDisposition} style={styles.skipBtn}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
