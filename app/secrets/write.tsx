import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { secretsAPI } from '../../services/api';
import { colors, typography, spacing, radius, secretTypeConfig, moodConfig } from '../../constants/theme';

const TYPES = ['diary', 'secret', 'note', 'letter', 'thought'] as const;
const MOODS = Object.keys(moodConfig) as string[];

export default function WriteSecretScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<string>('note');
  const [mood, setMood] = useState<string>('');
  const [isLocked, setIsLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (isEdit) {
      secretsAPI.getOne(id).then((res) => {
        const d = res.data.data;
        setTitle(d.title);
        setContent(d.content || '');
        setType(d.type);
        setMood(d.mood || '');
        setIsLocked(d.is_locked);
    }).catch(() => Alert.alert('Error', 'Could not load entry')).finally(() => setLoading(false));
    }
  }, [id]);

  const handleSave = async () => {
    if (!title.trim()) { Alert.alert('Error', 'Please add a title'); return; }
    setSaving(true);
    try {
      const payload = { title: title.trim(), content: content.trim(), type, mood: mood || undefined, isLocked };
      if (isEdit && id) {
        await secretsAPI.update(id, payload);
        Alert.alert('✅ Saved!', 'Entry updated.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        await secretsAPI.create(payload);
        Alert.alert('✅ Saved!', 'New entry created.', [{ text: 'OK', onPress: () => router.back() }]);
      }
    } catch {
      Alert.alert('Error', 'Could not save entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Entry', 'This will permanently delete this entry.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { if (id) await secretsAPI.delete(id); router.back(); },
      },
    ]);
  };

  const typeConf = secretTypeConfig[type] || secretTypeConfig.note;
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const charCount = content.length;

  if (loading) return <View style={styles.loading}><Text style={styles.loadingText}>Loading…</Text></View>;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>{isEdit ? 'Edit Entry' : 'New Entry'}</Text>
          <Text style={styles.wordCount}>{wordCount} words · {charCount} chars</Text>
        </View>
        <View style={styles.topBarRight}>
          {isEdit && (
            <TouchableOpacity onPress={handleDelete} style={styles.topDeleteBtn}>
              <Text style={styles.topDeleteText}>🗑</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={[styles.saveText, saving && { opacity: 0.3 }]}>{saving ? '…' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Type selector */}
        <Text style={styles.sectionLabel}>Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
          {TYPES.map((t) => {
            const conf = secretTypeConfig[t];
            const active = type === t;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.typeChip, active && { backgroundColor: conf.color, borderColor: conf.color }]}
                onPress={() => setType(t)}
              >
                <Text style={styles.typeEmoji}>{conf.emoji}</Text>
                <Text style={[styles.typeLabel, active && { color: colors.white, fontWeight: '700' }]}>{conf.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Title */}
        <TextInput
          style={styles.titleInput}
          placeholder="Title…"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          multiline
          maxLength={200}
        />

        {/* Mood picker */}
        <Text style={styles.sectionLabel}>Mood</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moodRow}>
          <TouchableOpacity
            style={[styles.moodChip, !mood && styles.moodChipActive]}
            onPress={() => setMood('')}
          >
            <Text style={styles.moodEmoji}>—</Text>
            <Text style={styles.moodLabel}>None</Text>
          </TouchableOpacity>
          {MOODS.map((m) => {
            const conf = moodConfig[m];
            const active = mood === m;
            return (
              <TouchableOpacity
                key={m}
                style={[styles.moodChip, active && { backgroundColor: conf.color + '30', borderColor: conf.color }]}
                onPress={() => setMood(active ? '' : m)}
              >
                <Text style={styles.moodEmoji}>{conf.emoji}</Text>
                <Text style={[styles.moodLabel, active && { color: conf.color, fontWeight: '700' }]}>{conf.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Content */}
        <View style={styles.contentBox}>
          <TextInput
            style={styles.contentInput}
            placeholder={`Start writing your ${typeConf.label.toLowerCase()}…\n\nThis is your private space. Write anything you want to remember, feel, or keep secret.`}
            placeholderTextColor={colors.textMuted}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* Lock toggle */}
        <TouchableOpacity
          style={[styles.lockRow, isLocked && styles.lockRowActive]}
          onPress={() => setIsLocked(!isLocked)}
        >
          <Text style={styles.lockEmoji}>{isLocked ? '🔒' : '🔓'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.lockLabel}>{isLocked ? 'Entry is locked' : 'Lock this entry'}</Text>
            <Text style={styles.lockDesc}>
              {isLocked ? 'This entry requires confirmation to view' : 'Add an extra layer of privacy to this entry'}
            </Text>
          </View>
          <View style={[styles.toggleTrack, isLocked && styles.toggleTrackOn]}>
            <View style={[styles.toggleThumb, isLocked && styles.toggleThumbOn]} />
          </View>
        </TouchableOpacity>

        {/* Save button */}
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.5 }]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : isEdit ? '💾 Update Entry' : '💾 Save Entry'}</Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { ...typography.body, color: colors.textSecondary },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backText: { color: colors.primary, fontSize: 15 },
  topBarCenter: { alignItems: 'center' },
  topBarTitle: { ...typography.h3 },
  wordCount: { ...typography.caption, color: colors.textMuted },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  topDeleteBtn: { padding: 4 },
  topDeleteText: { fontSize: 18 },
  saveText: { color: colors.primary, fontSize: 15, fontWeight: '700' },

  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 80 },

  sectionLabel: {
    ...typography.caption, color: colors.textMuted, textTransform: 'uppercase',
    letterSpacing: 0.8, fontWeight: '700', marginBottom: -4,
  },
  typeRow: { marginBottom: 0 },
  typeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginRight: 8,
  },
  typeEmoji: { fontSize: 16 },
  typeLabel: { ...typography.bodySmall, color: colors.textSecondary },

  titleInput: {
    ...typography.h2, color: colors.text,
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
    minHeight: 60,
  },

  moodRow: { marginBottom: 0 },
  moodChip: {
    alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, marginRight: 8,
  },
  moodChipActive: { borderColor: colors.textMuted, backgroundColor: colors.surfaceVariant },
  moodEmoji: { fontSize: 20 },
  moodLabel: { ...typography.caption, marginTop: 2 },

  contentBox: {
    backgroundColor: colors.surface, borderRadius: radius.xl,
    borderWidth: 1, borderColor: colors.border, minHeight: 280, padding: spacing.md,
  },
  contentInput: {
    ...typography.body, color: colors.text, lineHeight: 24, minHeight: 280, textAlignVertical: 'top',
  },

  lockRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.md,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  lockRowActive: { borderColor: colors.warning + '66', backgroundColor: colors.warning + '08' },
  lockEmoji: { fontSize: 22 },
  lockLabel: { ...typography.body, fontWeight: '600' },
  lockDesc: { ...typography.caption, marginTop: 2 },
  toggleTrack: { width: 46, height: 26, borderRadius: 13, backgroundColor: colors.surfaceVariant, padding: 3 },
  toggleTrackOn: { backgroundColor: colors.warning },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white },
  toggleThumbOn: { transform: [{ translateX: 20 }] },

  saveBtn: {
    backgroundColor: colors.secondary, borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center',
    shadowColor: colors.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  saveBtnText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
