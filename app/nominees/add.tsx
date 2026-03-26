import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, Animated, FlatList,
} from 'react-native';
import { TextInput } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { nomineesAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCESS_LEVELS = [
  {
    value: 'limited',
    label: 'Limited Access',
    desc: 'Can only access specific documents you assign',
    emoji: '🔐',
    color: colors.warning,
  },
  {
    value: 'full',
    label: 'Full Access',
    desc: 'Can access all current and future documents',
    emoji: '🔓',
    color: colors.success,
  },
];

const RELATIONSHIPS = [
  { label: 'Spouse', emoji: '💑' },
  { label: 'Parent', emoji: '👨‍👩‍👧' },
  { label: 'Child', emoji: '👦' },
  { label: 'Sibling', emoji: '🧑‍🤝‍🧑' },
  { label: 'Friend', emoji: '🤝' },
  { label: 'Lawyer', emoji: '⚖️' },
  { label: 'Doctor', emoji: '🩺' },
  { label: 'Accountant', emoji: '💼' },
  { label: 'Partner', emoji: '💼' },
  { label: 'Other', emoji: '👤' },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface NomineeEntry {
  id: string;
  name: string;
  email: string;
  phone: string;
  relationship: string;
  accessLevel: 'limited' | 'full';
  notifyOnInactivity: boolean;
}

const emptyEntry = (): NomineeEntry => ({
  id: Math.random().toString(36).slice(2),
  name: '',
  email: '',
  phone: '',
  relationship: '',
  accessLevel: 'limited',
  notifyOnInactivity: true,
});

// ─── Sub-component: single nominee form card ──────────────────────────────────

function NomineeCard({
  entry,
  index,
  total,
  onChange,
  onRemove,
}: {
  entry: NomineeEntry;
  index: number;
  total: number;
  onChange: (id: string, field: keyof NomineeEntry, value: any) => void;
  onRemove: (id: string) => void;
}) {
  const set = (field: keyof NomineeEntry, value: any) => onChange(entry.id, field, value);

  return (
    <View style={styles.card}>
      {/* Card header */}
      <View style={styles.cardHeader}>
        <View style={styles.cardIndexBadge}>
          <Text style={styles.cardIndexText}>{index + 1}</Text>
        </View>
        <Text style={styles.cardTitle}>
          {entry.name.trim() ? entry.name : `Nominee ${index + 1}`}
        </Text>
        {total > 1 && (
          <TouchableOpacity style={styles.removeCardBtn} onPress={() => onRemove(entry.id)}>
            <Text style={styles.removeCardBtnText}>✕ Remove</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Personal Info ── */}
      <Text style={styles.sectionLabel}>Personal Information</Text>

      <TextInput
        label="Full Name *"
        value={entry.name}
        onChangeText={(v) => set('name', v)}
        mode="outlined"
        style={styles.input}
        outlineColor={colors.border}
        activeOutlineColor={colors.primary}
        textColor={colors.text}
        theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
        left={<TextInput.Icon icon="account" color={colors.textSecondary} />}
      />

      <TextInput
        label="Email Address *"
        value={entry.email}
        onChangeText={(v) => set('email', v)}
        mode="outlined"
        keyboardType="email-address"
        autoCapitalize="none"
        style={styles.input}
        outlineColor={colors.border}
        activeOutlineColor={colors.primary}
        textColor={colors.text}
        theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
        left={<TextInput.Icon icon="email" color={colors.textSecondary} />}
      />

      <TextInput
        label="Phone Number (with country code)"
        value={entry.phone}
        onChangeText={(v) => set('phone', v)}
        mode="outlined"
        keyboardType="phone-pad"
        style={styles.input}
        outlineColor={colors.border}
        activeOutlineColor={colors.primary}
        textColor={colors.text}
        placeholder="+91XXXXXXXXXX"
        theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
        left={<TextInput.Icon icon="phone" color={colors.textSecondary} />}
      />

      {/* ── Relationship ── */}
      <Text style={styles.sectionLabel}>Relationship</Text>
      <View style={styles.chipGrid}>
        {RELATIONSHIPS.map((rel) => {
          const active = entry.relationship === rel.label;
          return (
            <TouchableOpacity
              key={rel.label}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => set('relationship', active ? '' : rel.label)}
            >
              <Text style={styles.chipEmoji}>{rel.emoji}</Text>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{rel.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Access Level ── */}
      <Text style={styles.sectionLabel}>Access Level</Text>
      <View style={styles.accessRow}>
        {ACCESS_LEVELS.map((level) => {
          const active = entry.accessLevel === level.value;
          return (
            <TouchableOpacity
              key={level.value}
              style={[
                styles.accessCard,
                active && { borderColor: level.color, backgroundColor: level.color + '14' },
              ]}
              onPress={() => set('accessLevel', level.value)}
            >
              <Text style={styles.accessEmoji}>{level.emoji}</Text>
              <Text style={[styles.accessLabel, active && { color: level.color }]}>
                {level.label}
              </Text>
              <Text style={styles.accessDesc}>{level.desc}</Text>
              <View style={[styles.radioCircle, active && { borderColor: level.color }]}>
                {active && <View style={[styles.radioDot, { backgroundColor: level.color }]} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Notify Toggle ── */}
      <TouchableOpacity
        style={[styles.toggleRow, entry.notifyOnInactivity && styles.toggleRowActive]}
        onPress={() => set('notifyOnInactivity', !entry.notifyOnInactivity)}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleLabel}>Notify on Inactivity</Text>
          <Text style={styles.toggleDesc}>
            Alert this nominee when your Dead Man's Switch triggers
          </Text>
        </View>
        <View style={[styles.toggleTrack, entry.notifyOnInactivity && styles.toggleTrackActive]}>
          <View style={[styles.toggleThumb, entry.notifyOnInactivity && styles.toggleThumbOn]} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function AddNomineeScreen() {
  const [nominees, setNominees] = useState<NomineeEntry[]>([emptyEntry()]);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const updateField = (id: string, field: keyof NomineeEntry, value: any) => {
    setNominees((prev) =>
      prev.map((n) => (n.id === id ? { ...n, [field]: value } : n))
    );
  };

  const addAnother = () => {
    setNominees((prev) => [...prev, emptyEntry()]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  };

  const removeEntry = (id: string) => {
    setNominees((prev) => prev.filter((n) => n.id !== id));
  };

  const validate = (): string | null => {
    for (let i = 0; i < nominees.length; i++) {
      const n = nominees[i];
      if (!n.name.trim()) return `Nominee ${i + 1}: Full name is required`;
      if (!n.email.trim()) return `Nominee ${i + 1}: Email address is required`;
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(n.email.trim())) return `Nominee ${i + 1}: Enter a valid email`;
    }
    // Check for duplicate emails
    const emails = nominees.map((n) => n.email.trim().toLowerCase());
    const unique = new Set(emails);
    if (unique.size !== emails.length) return 'Two or more nominees have the same email address';
    return null;
  };

  const handleSaveAll = async () => {
    const error = validate();
    if (error) { Alert.alert('Validation Error', error); return; }

    setSaving(true);
    let success = 0;
    const failures: string[] = [];

    for (const n of nominees) {
      try {
        await nomineesAPI.add({
          name: n.name.trim(),
          email: n.email.trim(),
          phone: n.phone.trim() || undefined,
          relationship: n.relationship || undefined,
          accessLevel: n.accessLevel,
          notifyOnInactivity: n.notifyOnInactivity,
        });
        success++;
      } catch (err: any) {
        failures.push(`${n.name}: ${err.response?.data?.message || 'failed'}`);
      }
    }

    setSaving(false);

    if (failures.length === 0) {
      Alert.alert(
        '✅ All Done!',
        `${success} nominee${success > 1 ? 's' : ''} added successfully. They've been notified by email.`,
        [{ text: 'Great!', onPress: () => router.back() }]
      );
    } else {
      Alert.alert(
        `${success} added, ${failures.length} failed`,
        failures.join('\n'),
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.topBarBtn}>
          <Text style={styles.cancelText}>✕ Cancel</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.topBarTitle}>Add Nominees</Text>
          <Text style={styles.topBarSub}>{nominees.length} person{nominees.length > 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity onPress={handleSaveAll} disabled={saving} style={styles.topBarBtn}>
          <Text style={[styles.saveText, saving && { opacity: 0.4 }]}>
            {saving ? 'Saving…' : 'Save All'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Info banner */}
        <View style={styles.infoBanner}>
          <Text style={styles.infoEmoji}>🛡️</Text>
          <Text style={styles.infoText}>
            Nominees are trusted people who can access your vault in emergencies or after your
            passing. Each will receive an email notification when added.
          </Text>
        </View>

        {/* Nominee cards */}
        {nominees.map((entry, idx) => (
          <NomineeCard
            key={entry.id}
            entry={entry}
            index={idx}
            total={nominees.length}
            onChange={updateField}
            onRemove={removeEntry}
          />
        ))}

        {/* Add another button */}
        <TouchableOpacity style={styles.addAnotherBtn} onPress={addAnother}>
          <Text style={styles.addAnotherIcon}>＋</Text>
          <View>
            <Text style={styles.addAnotherLabel}>Add Another Nominee</Text>
            <Text style={styles.addAnotherSub}>You can add unlimited nominees</Text>
          </View>
        </TouchableOpacity>

        {/* Save All button */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSaveAll}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>
            {saving
              ? 'Saving…'
              : nominees.length === 1
              ? 'Add Nominee'
              : `Add All ${nominees.length} Nominees`}
          </Text>
        </TouchableOpacity>

        {/* Summary preview */}
        {nominees.some((n) => n.name.trim()) && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Summary</Text>
            {nominees.map((n, i) => (
              <View key={n.id} style={styles.summaryRow}>
                <View style={styles.summaryAvatar}>
                  <Text style={styles.summaryAvatarText}>
                    {n.name.trim() ? n.name.trim()[0].toUpperCase() : '?'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryName}>{n.name.trim() || `Nominee ${i + 1}`}</Text>
                  <Text style={styles.summaryEmail}>{n.email.trim() || 'No email'}</Text>
                  {n.phone.trim() ? <Text style={styles.summaryPhone}>📞 {n.phone.trim()}</Text> : null}
                </View>
                <View style={[
                  styles.accessMini,
                  { backgroundColor: n.accessLevel === 'full' ? colors.success + '22' : colors.warning + '22' }
                ]}>
                  <Text style={[
                    styles.accessMiniText,
                    { color: n.accessLevel === 'full' ? colors.success : colors.warning }
                  ]}>
                    {n.accessLevel === 'full' ? '🔓 Full' : '🔐 Limited'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Top bar
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  topBarBtn: { minWidth: 70 },
  topBarTitle: { ...typography.h3, textAlign: 'center' },
  topBarSub: { ...typography.caption, color: colors.primary, textAlign: 'center' },
  cancelText: { color: colors.danger, fontSize: 14, fontWeight: '600' },
  saveText: { color: colors.primary, fontSize: 15, fontWeight: '700', textAlign: 'right' },

  // Scroll
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 60 },

  // Info banner
  infoBanner: {
    flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start',
    backgroundColor: colors.primary + '14', borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.primary + '33',
  },
  infoEmoji: { fontSize: 22, marginTop: 2 },
  infoText: { ...typography.bodySmall, color: colors.primary, flex: 1, lineHeight: 18 },

  // Card
  card: {
    backgroundColor: colors.surface, borderRadius: radius.xl,
    padding: spacing.lg, gap: spacing.md,
    borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  cardIndexBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  cardIndexText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  cardTitle: { ...typography.h3, flex: 1 },
  removeCardBtn: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full,
    backgroundColor: colors.danger + '20', borderWidth: 1, borderColor: colors.danger + '44',
  },
  removeCardBtnText: { color: colors.danger, fontSize: 12, fontWeight: '700' },

  // Section label
  sectionLabel: {
    ...typography.caption, color: colors.textMuted, textTransform: 'uppercase',
    letterSpacing: 0.8, fontWeight: '700', marginBottom: -4,
  },

  input: { backgroundColor: colors.background },

  // Relationship chips
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipEmoji: { fontSize: 14 },
  chipText: { ...typography.bodySmall, color: colors.textSecondary },
  chipTextActive: { color: colors.white, fontWeight: '700' },

  // Access level
  accessRow: { flexDirection: 'row', gap: spacing.sm },
  accessCard: {
    flex: 1, backgroundColor: colors.background, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1.5, borderColor: colors.border,
    gap: 4, alignItems: 'flex-start',
  },
  accessEmoji: { fontSize: 22, marginBottom: 2 },
  accessLabel: { ...typography.bodySmall, fontWeight: '700', color: colors.text },
  accessDesc: { ...typography.caption, color: colors.textMuted, lineHeight: 14 },
  radioCircle: {
    width: 18, height: 18, borderRadius: 9, borderWidth: 2,
    borderColor: colors.border, justifyContent: 'center', alignItems: 'center',
    alignSelf: 'flex-end', marginTop: 4,
  },
  radioDot: { width: 8, height: 8, borderRadius: 4 },

  // Toggle
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.background, borderRadius: radius.md,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  toggleRowActive: { borderColor: colors.primary + '66', backgroundColor: colors.primary + '08' },
  toggleLabel: { ...typography.body, fontWeight: '600' },
  toggleDesc: { ...typography.caption, marginTop: 2, lineHeight: 14 },
  toggleTrack: {
    width: 46, height: 26, borderRadius: 13, backgroundColor: colors.surfaceVariant, padding: 3,
  },
  toggleTrackActive: { backgroundColor: colors.primary },
  toggleThumb: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white,
  },
  toggleThumbOn: { transform: [{ translateX: 20 }] },

  // Add another btn
  addAnotherBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.xl,
    padding: spacing.lg, borderWidth: 1.5, borderColor: colors.primary + '55',
    borderStyle: 'dashed',
  },
  addAnotherIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '20',
    textAlign: 'center', lineHeight: 44, fontSize: 24, color: colors.primary, fontWeight: '700',
  },
  addAnotherLabel: { ...typography.h3, color: colors.primary },
  addAnotherSub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },

  // Save button
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: radius.xl,
    paddingVertical: 16, alignItems: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
  },
  saveBtnText: { color: colors.white, fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },

  // Summary
  summaryCard: {
    backgroundColor: colors.surface, borderRadius: radius.xl,
    padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border,
  },
  summaryTitle: { ...typography.h3, marginBottom: 4 },
  summaryRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border + '66',
  },
  summaryAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.secondary, justifyContent: 'center', alignItems: 'center',
  },
  summaryAvatarText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  summaryName: { ...typography.body, fontWeight: '600' },
  summaryEmail: { ...typography.caption },
  summaryPhone: { ...typography.caption, color: colors.textMuted },
  accessMini: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  accessMiniText: { fontSize: 11, fontWeight: '700' },
});
