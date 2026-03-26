import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doctorsAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

const DOC_COLORS = [
  { hex: '#3D7EFF', name: 'Blue' },
  { hex: '#00D4AA', name: 'Teal' },
  { hex: '#FF4757', name: 'Red' },
  { hex: '#C8980A', name: 'Gold' },
  { hex: '#8B5CF6', name: 'Purple' },
  { hex: '#EC4899', name: 'Pink' },
  { hex: '#F97316', name: 'Orange' },
  { hex: '#10B981', name: 'Green' },
];

const SPECIALTIES = [
  'General Practitioner', 'Cardiologist', 'Dermatologist', 'Endocrinologist',
  'Gastroenterologist', 'Neurologist', 'Orthopedic', 'Pediatrician',
  'Psychiatrist', 'Pulmonologist', 'Radiologist', 'Surgeon', 'Urologist', 'Other',
];

export default function AddDoctorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [name, setName]               = useState('');
  const [specialty, setSpecialty]     = useState('');
  const [phone, setPhone]             = useState('');
  const [hospitalClinic, setHospital] = useState('');
  const [email, setEmail]             = useState('');
  const [city, setCity]               = useState('');
  const [notes, setNotes]             = useState('');
  const [color, setColor]             = useState('#3D7EFF');
  const [saving, setSaving]           = useState(false);
  const [loading, setLoading]         = useState(isEdit);
  const [showSpecialties, setShowSpec] = useState(false);

  useEffect(() => {
    if (isEdit && id) {
      doctorsAPI.getOne(id).then((res) => {
        const d = res.data.data;
        setName(d.name || '');
        setSpecialty(d.specialty || '');
        setPhone(d.phone || '');
        setHospital(d.hospital_clinic || '');
        setEmail(d.email || '');
        setCity(d.city || '');
        setNotes(d.notes || '');
        setColor(d.color || '#3D7EFF');
      }).catch(() => Alert.alert('Error', 'Could not load doctor')).finally(() => setLoading(false));
    }
  }, [id]);

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Error', 'Doctor name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        specialty: specialty.trim() || undefined,
        phone: phone.trim() || undefined,
        hospitalClinic: hospitalClinic.trim() || undefined,
        email: email.trim() || undefined,
        city: city.trim() || undefined,
        notes: notes.trim() || undefined,
        color,
      };
      if (isEdit && id) {
        await doctorsAPI.update(id, payload);
        Alert.alert('Saved', 'Doctor details updated.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        await doctorsAPI.create(payload);
        Alert.alert('Added', `Dr. ${name.trim()} saved to your contact book.`, [{ text: 'OK', onPress: () => router.back() }]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save doctor');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Remove Doctor', `Remove Dr. ${name} from your contact book?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { if (id) await doctorsAPI.delete(id); router.back(); } },
    ]);
  };

  if (loading) return (
    <View style={styles.loading}>
      <Text style={styles.loadingText}>Loading…</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{isEdit ? 'Edit Doctor' : 'Add Doctor'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {isEdit && (
              <TouchableOpacity onPress={handleDelete}>
                <Text style={styles.deleteHeaderText}>Remove</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleSave} disabled={saving}>
              <Text style={[styles.saveText, saving && { opacity: 0.3 }]}>{saving ? '…' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Avatar preview */}
          <View style={styles.avatarPreview}>
            <View style={[styles.avatarCircle, { backgroundColor: color + '20', borderColor: color + '55' }]}>
              <Text style={[styles.avatarInitial, { color }]}>
                {name.trim().charAt(0).toUpperCase() || 'D'}
              </Text>
            </View>
            <Text style={styles.avatarHint}>Dr. {name.trim() || 'Name'}</Text>
          </View>

          {/* Color picker */}
          <Text style={styles.sectionLabel}>Badge Color</Text>
          <View style={styles.colorRow}>
            {DOC_COLORS.map((c) => (
              <TouchableOpacity
                key={c.hex}
                style={[styles.colorSwatch, { backgroundColor: c.hex }, color === c.hex && styles.colorSwatchActive]}
                onPress={() => setColor(c.hex)}
              >
                {color === c.hex && <Text style={styles.colorCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Name */}
          <Text style={styles.sectionLabel}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Priya Sharma, Rajesh Mehta…"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          {/* Specialty */}
          <Text style={styles.sectionLabel}>Specialty</Text>
          <TouchableOpacity
            style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            onPress={() => setShowSpec(!showSpecialties)}
            activeOpacity={0.8}
          >
            <Text style={{ color: specialty ? colors.text : colors.textMuted, fontSize: 15 }}>
              {specialty || 'Select specialty…'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>{showSpecialties ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {showSpecialties && (
            <View style={styles.dropdown}>
              {SPECIALTIES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.dropItem, specialty === s && styles.dropItemActive]}
                  onPress={() => { setSpecialty(s); setShowSpec(false); }}
                >
                  <Text style={[styles.dropText, specialty === s && { color, fontWeight: '700' }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Phone */}
          <Text style={styles.sectionLabel}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="+91 98765 43210"
            placeholderTextColor={colors.textMuted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          {/* Hospital */}
          <Text style={styles.sectionLabel}>Hospital / Clinic</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Apollo Hospital, City Clinic…"
            placeholderTextColor={colors.textMuted}
            value={hospitalClinic}
            onChangeText={setHospital}
          />

          {/* Email */}
          <Text style={styles.sectionLabel}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="doctor@hospital.com"
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {/* City */}
          <Text style={styles.sectionLabel}>City</Text>
          <TextInput
            style={styles.input}
            placeholder="Mumbai, Delhi, Bangalore…"
            placeholderTextColor={colors.textMuted}
            value={city}
            onChangeText={setCity}
          />

          {/* Notes */}
          <Text style={styles.sectionLabel}>Notes</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
            placeholder="Appointment notes, visiting hours, referral info…"
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: color }, saving && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>{saving ? 'Saving…' : isEdit ? '💾 Update Doctor' : '+ Save Doctor'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading:   { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { ...typography.body, color: colors.textSecondary },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backText:         { color: colors.primary, fontSize: 15 },
  topBarTitle:      { ...typography.h3 },
  saveText:         { color: colors.secondary, fontSize: 15, fontWeight: '700' },
  deleteHeaderText: { color: colors.danger, fontSize: 14, fontWeight: '500' },

  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 80 },

  avatarPreview: { alignItems: 'center', gap: 10, marginBottom: 8 },
  avatarCircle:  { width: 80, height: 80, borderRadius: 40, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 34, fontWeight: '700' },
  avatarHint:    { fontSize: 15, color: colors.textSecondary, fontWeight: '500' },

  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  colorSwatch: {
    width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'transparent',
  },
  colorSwatchActive: { borderColor: colors.white, transform: [{ scale: 1.15 }] },
  colorCheck: { color: colors.white, fontSize: 16, fontWeight: '800' },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: -4,
  },
  input: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 15,
  },

  dropdown: {
    backgroundColor: colors.surfaceVariant, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  dropItem:       { paddingHorizontal: 16, paddingVertical: 12 },
  dropItemActive: { backgroundColor: colors.surface },
  dropText:       { fontSize: 14, color: colors.textSecondary },

  saveBtn:    { borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: spacing.sm },
  saveBtnText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
