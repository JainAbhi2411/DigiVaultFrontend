import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
  Alert, KeyboardAvoidingView, Platform, TextInput, Animated,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';
import { prescriptionsAPI, doctorsAPI } from '../../services/api';
import { colors, spacing, radius, shadows, frequencyConfig } from '../../constants/theme';

const MED_COLORS = [
  { hex: '#3B82F6', name: 'Blue' },
  { hex: '#10B981', name: 'Green' },
  { hex: '#EF4444', name: 'Red' },
  { hex: '#F59E0B', name: 'Amber' },
  { hex: '#8B5CF6', name: 'Purple' },
  { hex: '#EC4899', name: 'Pink' },
  { hex: '#14B8A6', name: 'Teal' },
  { hex: '#F97316', name: 'Orange' },
];

const FREQUENCIES = Object.entries(frequencyConfig).map(([key, val]) => ({ key, ...val }));

const HOURS   = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

// ── Schedule daily alarm notifications ────────────────────────────────────────
async function scheduleAlarms(medicineName: string, dosage: string, times: string[]) {
  try {
    // Lazy require prevents Expo Go SDK 53 side-effect crash at module-load time
    const N = require('expo-notifications');
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: true }),
    });
    await N.requestPermissionsAsync();
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('medication-reminders', {
        name: 'Medication Reminders',
        importance: N.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
      });
    }
    // Cancel existing alarms for this medicine
    const all = await N.getAllScheduledNotificationsAsync();
    for (const n of all) {
      if (n.content.data?.medicine === medicineName) {
        await N.cancelScheduledNotificationAsync(n.identifier);
      }
    }
    if (times.length === 0) return;
    for (const timeStr of times) {
      const [h, m] = timeStr.split(':').map(Number);
      await N.scheduleNotificationAsync({
        content: {
          title: `💊 Medication Reminder`,
          body:  dosage ? `${medicineName} — ${dosage}` : `Time to take ${medicineName}`,
          sound: 'default',
          data:  { medicine: medicineName, time: timeStr },
          ...(Platform.OS === 'android' && { channelId: 'medication-reminders' }),
        },
        trigger: { hour: h, minute: m, repeats: true } as any,
      });
    }
  } catch (e) {
    console.warn('Notification scheduling skipped (Expo Go?):', e);
  }
}


// ── Time picker modal ─────────────────────────────────────────────────────────
function TimePicker({ visible, current, onDone, onCancel }: {
  visible: boolean; current: string;
  onDone: (t: string) => void; onCancel: () => void;
}) {
  const [h, setH] = useState(current.split(':')[0]);
  const [m, setM] = useState(current.split(':')[1] || '00');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={tp.overlay}>
        <View style={tp.sheet}>
          <View style={tp.header}>
            <TouchableOpacity onPress={onCancel}><Text style={tp.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={tp.title}>Select Time</Text>
            <TouchableOpacity onPress={() => onDone(`${h}:${m}`)}><Text style={tp.done}>Done</Text></TouchableOpacity>
          </View>
          <View style={tp.preview}>
            <Text style={tp.previewTime}>{h}:{m}</Text>
            <Text style={tp.previewLabel}>{parseInt(h) < 12 ? 'AM' : 'PM'} · {parseInt(h) === 8 ? 'Morning' : parseInt(h) === 13 ? 'Afternoon' : parseInt(h) >= 20 ? 'Night' : 'Daytime'}</Text>
          </View>
          <View style={tp.wheels}>
            <View style={tp.wheelCol}>
              <Text style={tp.wheelLabel}>Hour</Text>
              <ScrollView style={tp.wheel} showsVerticalScrollIndicator={false}>
                {HOURS.map(hh => (
                  <TouchableOpacity key={hh} style={[tp.slot, h === hh && tp.slotActive]} onPress={() => setH(hh)}>
                    <Text style={[tp.slotText, h === hh && tp.slotTextActive]}>{hh}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <Text style={tp.colon}>:</Text>
            <View style={tp.wheelCol}>
              <Text style={tp.wheelLabel}>Min</Text>
              <ScrollView style={tp.wheel} showsVerticalScrollIndicator={false}>
                {MINUTES.map(mm => (
                  <TouchableOpacity key={mm} style={[tp.slot, m === mm && tp.slotActive]} onPress={() => setM(mm)}>
                    <Text style={[tp.slotText, m === mm && tp.slotTextActive]}>{mm}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
const tp = StyleSheet.create({
  overlay:        { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
  sheet:          { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40 },
  header:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  title:          { fontSize: 16, fontWeight: '800', color: colors.text },
  cancel:         { fontSize: 15, color: colors.textMuted },
  done:           { fontSize: 15, fontWeight: '800', color: colors.primary },
  preview:        { alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  previewTime:    { fontSize: 48, fontWeight: '900', color: colors.text, letterSpacing: -2 },
  previewLabel:   { fontSize: 12, color: colors.textMuted, marginTop: 4, fontWeight: '600' },
  wheels:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 8 },
  wheelCol:       { alignItems: 'center', gap: 8 },
  wheelLabel:     { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  wheel:          { height: 200, width: 80 },
  slot:           { paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  slotActive:     { backgroundColor: colors.primary },
  slotText:       { fontSize: 22, fontWeight: '700', color: colors.textMuted },
  slotTextActive: { color: '#000', fontWeight: '900' },
  colon:          { fontSize: 36, fontWeight: '900', color: colors.textMuted, marginTop: 28 },
});

// ═════════════════════════════════════════════════════════════════════════════
export default function AddPrescriptionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [medicineName, setMedicineName] = useState('');
  const [dosage,       setDosage]       = useState('');
  const [frequency,    setFrequency]    = useState('daily');
  const [times,        setTimes]        = useState<string[]>(['08:00']);
  const [startDate,    setStartDate]    = useState(new Date().toISOString().split('T')[0]);
  const [endDate,      setEndDate]      = useState('');
  const [doctorName,   setDoctorName]   = useState('');
  const [notes,        setNotes]        = useState('');
  const [color,        setColor]        = useState('#3B82F6');
  const [saving,       setSaving]       = useState(false);
  const [loading,      setLoading]      = useState(isEdit);
  const [pickerIdx,    setPickerIdx]    = useState<number | null>(null); // which time slot is being picked
  const [doctors,      setDoctors]      = useState<any[]>([]);
  const [selectedDoc,  setSelectedDoc]  = useState<any>(null);

  useEffect(() => {
    // Load available doctors
    doctorsAPI.getAll().then(r => setDoctors(r.data.data || [])).catch(() => {});
    if (isEdit && id) {
      prescriptionsAPI.getOne(id).then((res) => {
        const d = res.data.data;
        setMedicineName(d.medicine_name);
        setDosage(d.dosage || '');
        setFrequency(d.frequency);
        setTimes(d.times_of_day || ['08:00']);
        setStartDate(d.start_date);
        setEndDate(d.end_date || '');
        setDoctorName(d.doctor_name || '');
        setNotes(d.notes || '');
        setColor(d.color || '#3B82F6');
      }).catch(() => Alert.alert('Error', 'Could not load prescription')).finally(() => setLoading(false));
    }
  }, [id]);

  const onSelectFrequency = (key: string) => {
    setFrequency(key);
    const conf = (frequencyConfig as any)[key];
    if (conf?.times?.length > 0) setTimes([...conf.times]); else setTimes([]);
  };

  const handleSave = async () => {
    if (!medicineName.trim()) { Alert.alert('Error', 'Medicine name is required'); return; }
    if (!startDate)           { Alert.alert('Error', 'Start date is required'); return; }
    setSaving(true);
    try {
      const payload = {
        medicineName: medicineName.trim(),
        dosage:       dosage.trim() || undefined,
        frequency,
        timesOfDay:   times,
        startDate,
        endDate:      endDate || undefined,
        doctorId:     selectedDoc?.id || undefined,
        doctorName:   selectedDoc?.name || doctorName.trim() || undefined,
        notes:        notes.trim() || undefined,
        color,
      };
      if (isEdit && id) {
        await prescriptionsAPI.update(id, payload);
      } else {
        await prescriptionsAPI.create(payload);
      }
      // Schedule local alarms
      if (times.length > 0) {
        await scheduleAlarms(medicineName.trim(), dosage.trim(), times);
        Alert.alert(
          '✅ Saved & Alarms Set!',
          `${medicineName} added.\n🔔 Daily reminders at ${times.join(', ')}`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('✅ Saved', `${medicineName} added.`, [{ text: 'OK', onPress: () => router.back() }]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save prescription');
    } finally { setSaving(false); }
  };

  if (loading) return (
    <SafeAreaView style={styles.safe}><View style={styles.loadingCenter}>
      <Text style={{ fontSize: 40 }}>💊</Text>
      <Text style={styles.loadingText}>Loading…</Text>
    </View></SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        {/* Time picker modal */}
        {pickerIdx !== null && (
          <TimePicker
            visible
            current={times[pickerIdx] || '08:00'}
            onDone={(t) => { const next = [...times]; next[pickerIdx!] = t; setTimes(next); setPickerIdx(null); }}
            onCancel={() => setPickerIdx(null)}
          />
        )}

        {/* ── Top bar ───────────────────────────────────────── */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{isEdit ? 'Edit Prescription' : 'Add Medication'}</Text>
          <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.4 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? '…' : 'Save'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* ── Medicine name ──────────────────────────────── */}
          <Text style={styles.sectionTitle}>Medicine Name *</Text>
          <View style={styles.inputBox}>
            <Text style={styles.inputIcon}>💊</Text>
            <TextInput style={styles.inputField} placeholder="e.g. Paracetamol, Metformin…" placeholderTextColor={colors.textMuted} value={medicineName} onChangeText={setMedicineName} />
          </View>

          {/* ── Dosage ─────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Dosage</Text>
          <View style={styles.inputBox}>
            <Text style={styles.inputIcon}>⚖️</Text>
            <TextInput style={styles.inputField} placeholder="e.g. 500mg, 1 tablet, 10ml…" placeholderTextColor={colors.textMuted} value={dosage} onChangeText={setDosage} />
          </View>

          {/* ── Frequency ─────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Frequency</Text>
          <View style={styles.freqGrid}>
            {FREQUENCIES.map((f) => {
              const active = frequency === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.freqCard, active && { borderColor: color, backgroundColor: color + '15' }]}
                  onPress={() => onSelectFrequency(f.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.freqLabel, active && { color }]}>{(f as any).label}</Text>
                  {(f as any).times?.length > 0 && (
                    <Text style={styles.freqHint}>{(f as any).times.join(' & ')}</Text>
                  )}
                  <View style={[styles.radioRing, active && { borderColor: color }]}>
                    {active && <View style={[styles.radioDot, { backgroundColor: color }]} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── Alarm times ────────────────────────────────── */}
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>🔔 Alarm Times</Text>
            <TouchableOpacity onPress={() => setTimes(prev => [...prev, '12:00'])} style={styles.addTimeBtn}>
              <Text style={[styles.addTimeBtnText, { color }]}>＋ Add</Text>
            </TouchableOpacity>
          </View>

          {times.length === 0 ? (
            <View style={styles.noAlarmCard}>
              <Text style={styles.noAlarmText}>No alarms set — tap ＋ Add to schedule reminders</Text>
            </View>
          ) : (
            <View style={styles.alarmsCard}>
              {times.map((t, idx) => (
                <View key={idx}>
                  {idx > 0 && <View style={styles.alarmDivider} />}
                  <View style={styles.alarmRow}>
                    <View style={[styles.alarmBadge, { backgroundColor: color + '18', borderColor: color + '44' }]}>
                      <Text style={[styles.alarmBadgeText, { color }]}>🔔 {idx + 1}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.alarmTimeBtn, { borderColor: color + '66' }]}
                      onPress={() => setPickerIdx(idx)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.alarmTimeText, { color }]}>{t}</Text>
                      <Text style={styles.alarmTimePeriod}>{parseInt(t.split(':')[0]) < 12 ? 'AM' : 'PM'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setTimes(times.filter((_, i) => i !== idx))} style={styles.removeAlarmBtn}>
                      <Text style={styles.removeAlarmText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* ── Date range ─────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Date Range</Text>
          <View style={styles.dateRow}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.dateLabel}>Start *</Text>
              <View style={styles.inputBox}>
                <Text style={styles.inputIcon}>📅</Text>
                <TextInput style={styles.inputField} value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} keyboardType="numbers-and-punctuation" />
              </View>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.dateLabel}>End (optional)</Text>
              <View style={styles.inputBox}>
                <Text style={styles.inputIcon}>🏁</Text>
                <TextInput style={styles.inputField} value={endDate} onChangeText={setEndDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} keyboardType="numbers-and-punctuation" />
              </View>
            </View>
          </View>

          {/* ── Doctor ─────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Prescribed By</Text>
          {doctors.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.docChip, !selectedDoc && { backgroundColor: color, borderColor: color }]}
                  onPress={() => { setSelectedDoc(null); setDoctorName(''); }}
                >
                  <Text style={[styles.docChipText, !selectedDoc && { color: '#000' }]}>None</Text>
                </TouchableOpacity>
                {doctors.map(d => (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.docChip, selectedDoc?.id === d.id && { backgroundColor: d.color || color, borderColor: d.color || color }]}
                    onPress={() => { setSelectedDoc(d); setDoctorName(d.name); }}
                  >
                    <View style={[styles.docChipDot, { backgroundColor: d.color || color }]} />
                    <Text style={[styles.docChipText, selectedDoc?.id === d.id && { color: '#000', fontWeight: '800' }]}>Dr. {d.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.inputBox}>
              <Text style={styles.inputIcon}>🩺</Text>
              <TextInput style={styles.inputField} placeholder="Dr. Smith…" placeholderTextColor={colors.textMuted} value={doctorName} onChangeText={setDoctorName} />
            </View>
          )}

          {/* ── Notes ──────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Notes / Instructions</Text>
          <View style={[styles.inputBox, { alignItems: 'flex-start' }]}>
            <Text style={[styles.inputIcon, { marginTop: 2 }]}>📝</Text>
            <TextInput
              style={[styles.inputField, { minHeight: 72, textAlignVertical: 'top' }]}
              placeholder="Take with food, avoid alcohol, store in cool place…"
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          {/* ── Color picker ───────────────────────────────── */}
          <Text style={styles.sectionTitle}>Card Color</Text>
          <View style={styles.colorRow}>
            {MED_COLORS.map((c) => (
              <TouchableOpacity
                key={c.hex}
                style={[styles.swatch, { backgroundColor: c.hex }, color === c.hex && styles.swatchActive]}
                onPress={() => setColor(c.hex)}
              >
                {color === c.hex && <Text style={styles.swatchCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* ── CTA ────────────────────────────────────────── */}
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: color }, saving && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaBtnText}>
              {saving ? 'Saving…' : times.length > 0
                ? `💊 Save & Set ${times.length} Alarm${times.length > 1 ? 's' : ''}`
                : '💊 Save Prescription'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: colors.background },
  loadingCenter:{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText:  { fontSize: 16, color: colors.textSecondary },

  // Top bar
  topBar:       { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  backBtn:      { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backIcon:     { fontSize: 18, color: colors.primary, lineHeight: 22 },
  topBarTitle:  { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
  saveBtn:      { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, ...shadows.goldGlow },
  saveBtnText:  { fontSize: 14, fontWeight: '800', color: '#000' },

  content:      { padding: spacing.lg, gap: 16, paddingBottom: 100 },

  row:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },

  // Inputs
  inputBox:   { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, gap: 10 },
  inputIcon:  { fontSize: 16 },
  inputField: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 15 },

  // Frequency grid
  freqGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  freqCard:  { flex: 1, minWidth: '45%', backgroundColor: colors.surface, borderRadius: radius.xl, padding: 14, borderWidth: 1.5, borderColor: colors.border, gap: 4 },
  freqLabel: { fontSize: 14, fontWeight: '800', color: colors.text },
  freqHint:  { fontSize: 11, color: colors.textMuted },
  radioRing: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end', marginTop: 4 },
  radioDot:  { width: 8, height: 8, borderRadius: 4 },

  // Alarm times
  addTimeBtn:     { backgroundColor: colors.surfaceVariant, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  addTimeBtnText: { fontSize: 13, fontWeight: '800' },
  noAlarmCard:    { backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  noAlarmText:    { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  alarmsCard:     { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.card },
  alarmDivider:   { height: 1, backgroundColor: colors.border },
  alarmRow:       { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  alarmBadge:     { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1 },
  alarmBadgeText: { fontSize: 12, fontWeight: '700' },
  alarmTimeBtn:   { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6, backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1 },
  alarmTimeText:  { fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  alarmTimePeriod:{ fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  removeAlarmBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceVariant, alignItems: 'center', justifyContent: 'center' },
  removeAlarmText:{ fontSize: 14, color: colors.danger },

  // Date
  dateRow:   { flexDirection: 'row', gap: 10 },
  dateLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '700' },

  // Doctor chips
  docChip:     { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  docChipDot:  { width: 8, height: 8, borderRadius: 4 },
  docChipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },

  // Colors
  colorRow:    { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  swatch:      { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatchActive:{ borderColor: colors.white, transform: [{ scale: 1.18 }] },
  swatchCheck: { color: colors.white, fontSize: 16, fontWeight: '900' },

  // CTA
  ctaBtn:    { borderRadius: radius.xl, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ctaBtnText:{ fontSize: 16, fontWeight: '900', color: colors.white },
});
