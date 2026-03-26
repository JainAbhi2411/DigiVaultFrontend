import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { medicalReportsAPI, doctorsAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

export default function AddMedicalReportScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [title, setTitle]           = useState('');
  const [doctorId, setDoctorId]     = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [reportDate, setDate]       = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes]           = useState('');
  const [file, setFile]             = useState<any>(null);
  const [doctors, setDoctors]       = useState<any[]>([]);
  const [showDoctors, setShowDoc]   = useState(false);
  const [saving, setSaving]         = useState(false);
  const [loading, setLoading]       = useState(isEdit);

  useEffect(() => {
    doctorsAPI.getAll().then((res) => setDoctors(res.data.data || [])).catch(() => {});
    if (isEdit && id) {
      medicalReportsAPI.getOne(id).then((res) => {
        const d = res.data.data;
        setTitle(d.title || '');
        setDoctorId(d.doctor_id || '');
        setDoctorName(d.doctor_name || '');
        setDate(d.report_date || new Date().toISOString().split('T')[0]);
        setNotes(d.notes || '');
      }).catch(() => Alert.alert('Error', 'Could not load report')).finally(() => setLoading(false));
    }
  }, [id]);

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        setFile(result.assets[0]);
      }
    } catch {
      Alert.alert('Error', 'Could not pick file');
    }
  };

  const handleSave = async () => {
    if (!title.trim())                    { Alert.alert('Error', 'Report title is required'); return; }
    if (!isEdit && !file)                 { Alert.alert('Error', 'Please select a file to upload'); return; }

    setSaving(true);
    try {
      if (isEdit && id) {
        // Edit — update metadata only (file replacement not supported)
        await medicalReportsAPI.update(id, {
          title: title.trim(),
          doctorId: doctorId || undefined,
          reportDate: reportDate || undefined,
          notes: notes.trim() || undefined,
        });
        Alert.alert('Updated', 'Report details saved.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        // Create — multipart upload
        const form = new FormData();
        form.append('title', title.trim());
        if (doctorId)         form.append('doctorId', doctorId);
        // Backend requires reportDate; default to today if not set
        form.append('reportDate', reportDate || new Date().toISOString().split('T')[0]);
        if (notes.trim())     form.append('notes', notes.trim());
        form.append('file', {
          uri:  file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        } as any);

        await medicalReportsAPI.create(form);
        Alert.alert('Uploaded', `"${title.trim()}" saved to your medical reports.`, [{ text: 'OK', onPress: () => router.back() }]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save report');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Report', 'Permanently delete this report?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { if (id) await medicalReportsAPI.delete(id); router.back(); } },
    ]);
  };

  if (loading) return (
    <View style={styles.loading}><Text style={styles.loadingText}>Loading…</Text></View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{isEdit ? 'Edit Report' : 'Upload Report'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {isEdit && (
              <TouchableOpacity onPress={handleDelete}>
                <Text style={styles.deleteHeaderText}>Delete</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleSave} disabled={saving}>
              <Text style={[styles.saveText, saving && { opacity: 0.3 }]}>{saving ? '…' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          {/* File picker */}
          {!isEdit && (
            <>
              <Text style={styles.sectionLabel}>File *</Text>
              <TouchableOpacity style={styles.filePicker} onPress={pickFile} activeOpacity={0.8}>
                {file ? (
                  <View style={styles.fileSelected}>
                    <View style={styles.fileIconBox}>
                      <Text style={styles.fileIconText}>{(file.name?.split('.').pop() || 'FILE').toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                      <Text style={styles.fileSize}>{file.size ? `${(file.size / 1024).toFixed(1)} KB` : ''}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setFile(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Text style={styles.fileRemove}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.filePrompt}>
                    <Text style={styles.filePromptIcon}>⬆</Text>
                    <Text style={styles.filePromptTitle}>Choose file</Text>
                    <Text style={styles.filePromptSub}>PDF, JPG, PNG (up to 50 MB)</Text>
                  </View>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* Title */}
          <Text style={styles.sectionLabel}>Report Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Blood Test – March 2025, Chest X-Ray…"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          {/* Doctor picker */}
          <Text style={styles.sectionLabel}>Doctor / Issued By</Text>
          <TouchableOpacity
            style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            onPress={() => setShowDoc(!showDoctors)}
            activeOpacity={0.8}
          >
            <Text style={{ color: doctorName ? colors.text : colors.textMuted, fontSize: 15 }}>
              {doctorName ? `Dr. ${doctorName}` : doctors.length > 0 ? 'Select a doctor…' : 'No doctors saved yet'}
            </Text>
            {doctors.length > 0 && <Text style={{ color: colors.textMuted, fontSize: 12 }}>{showDoctors ? '▲' : '▼'}</Text>}
          </TouchableOpacity>
          {showDoctors && doctors.length > 0 && (
            <View style={styles.dropdown}>
              <TouchableOpacity
                style={styles.dropItem}
                onPress={() => { setDoctorId(''); setDoctorName(''); setShowDoc(false); }}
              >
                <Text style={styles.dropText}>— None</Text>
              </TouchableOpacity>
              {doctors.map((d: any) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.dropItem, doctorId === d.id && styles.dropItemActive]}
                  onPress={() => { setDoctorId(d.id); setDoctorName(d.name); setShowDoc(false); }}
                >
                  <Text style={[styles.dropText, doctorId === d.id && { color: colors.secondary, fontWeight: '700' }]}>
                    Dr. {d.name}{d.specialty ? ` — ${d.specialty}` : ''}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Date */}
          <Text style={styles.sectionLabel}>Report Date</Text>
          <TextInput
            style={styles.input}
            value={reportDate}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
          />

          {/* Notes */}
          <Text style={styles.sectionLabel}>Notes</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
            placeholder="Doctor's remarks, findings, follow-up instructions…"
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Uploading…' : isEdit ? '💾 Update Report' : '⬆ Upload Report'}
            </Text>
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
  saveText:         { color: colors.danger, fontSize: 15, fontWeight: '700' },
  deleteHeaderText: { color: colors.danger, fontSize: 14, fontWeight: '500' },

  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 80 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: -4,
  },

  input: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 15,
  },

  // File picker
  filePicker: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed',
    overflow: 'hidden',
  },
  filePrompt: { alignItems: 'center', paddingVertical: 28, gap: 6 },
  filePromptIcon:  { fontSize: 28, color: colors.danger },
  filePromptTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  filePromptSub:   { fontSize: 13, color: colors.textMuted },
  fileSelected: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: 12 },
  fileIconBox:  { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.danger + '18', borderWidth: 1, borderColor: colors.danger + '44', alignItems: 'center', justifyContent: 'center' },
  fileIconText: { fontSize: 10, fontWeight: '800', color: colors.danger, letterSpacing: 0.5 },
  fileName:     { fontSize: 14, fontWeight: '600', color: colors.text },
  fileSize:     { fontSize: 12, color: colors.textMuted },
  fileRemove:   { fontSize: 14, color: colors.danger, padding: 4 },

  dropdown: {
    backgroundColor: colors.surfaceVariant, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  dropItem:       { paddingHorizontal: 16, paddingVertical: 12 },
  dropItemActive: { backgroundColor: colors.surface },
  dropText:       { fontSize: 14, color: colors.textSecondary },

  saveBtn:     { backgroundColor: colors.danger, borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: spacing.sm },
  saveBtnText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
