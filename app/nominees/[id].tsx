import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, TextInput, ActivityIndicator, Switch,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { nomineesAPI, documentsAPI } from '../../services/api';
import { colors, spacing, radius, categoryColors, shadows } from '../../constants/theme';

const ACCESS_LEVELS = [
  { value: 'limited', label: '🔐 Limited Access', desc: 'Only assigned documents', color: colors.warning },
  { value: 'full',    label: '🔓 Full Access',    desc: 'All vault documents',     color: '#10B981' },
];

const RELATIONSHIPS = [
  { label: 'Spouse', emoji: '💑' }, { label: 'Parent', emoji: '👨‍👩‍👧' },
  { label: 'Child',  emoji: '👦' }, { label: 'Sibling', emoji: '🧑‍🤝‍🧑' },
  { label: 'Friend', emoji: '🤝' }, { label: 'Lawyer',     emoji: '⚖️' },
  { label: 'Doctor', emoji: '🩺' }, { label: 'Accountant', emoji: '💼' },
  { label: 'Other',  emoji: '👤' },
];

type Tab = 'details' | 'documents';

// ── Small input field ──────────────────────────────────────────────────────────
function Field({
  icon, label, value, onChange, keyboardType = 'default', autoCapitalize = 'words', placeholder = '',
}: {
  icon: string; label: string; value: string; onChange: (t: string) => void;
  keyboardType?: any; autoCapitalize?: any; placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={fStyles.wrap}>
      <Text style={fStyles.label}>{label}</Text>
      <View style={[fStyles.box, focused && fStyles.boxFocused]}>
        <Text style={fStyles.icon}>{icon}</Text>
        <TextInput
          style={fStyles.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
    </View>
  );
}
const fStyles = StyleSheet.create({
  wrap:       { gap: 6 },
  label:      { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  box:        { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, gap: 10 },
  boxFocused: { borderColor: colors.primary, backgroundColor: colors.surface },
  icon:       { fontSize: 16 },
  input:      { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 15 },
});

export default function NomineeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [nominee,    setNominee]   = useState<any>(null);
  const [allDocs,    setAllDocs]   = useState<any[]>([]);
  const [assignedIds, setAssigned] = useState<Set<string>>(new Set());
  const [loading,    setLoading]   = useState(true);
  const [saving,     setSaving]    = useState(false);
  const [savingDocs, setSavingDocs] = useState(false);
  const [docsDirty,  setDocsDirty] = useState(false);
  const [activeTab,  setTab]       = useState<Tab>('details');

  const [name,               setName]               = useState('');
  const [email,              setEmail]              = useState('');
  const [phone,              setPhone]              = useState('');
  const [relationship,       setRelationship]       = useState('');
  const [accessLevel,        setAccessLevel]        = useState<'limited' | 'full'>('limited');
  const [notifyOnInactivity, setNotify]             = useState(true);

  const load = async () => {
    try {
      const [nomRes, docsRes] = await Promise.all([
        nomineesAPI.getAll(),
        documentsAPI.getAll({ limit: 100 }),
      ]);
      const nom = nomRes.data.data.find((n: any) => n.id === id);
      if (!nom) { Alert.alert('Not found'); return; }
      setNominee(nom);
      setName(nom.name); setEmail(nom.email); setPhone(nom.phone || '');
      setRelationship(nom.relationship || ''); setAccessLevel(nom.access_level);
      setNotify(nom.notify_on_inactivity);
      setAllDocs(docsRes.data.data);

      const assignedRes = await nomineesAPI.getDocuments(id);
      setAssigned(new Set<string>((assignedRes.data.data || []).map((d: any) => d.id)));
    } catch { Alert.alert('Error', 'Could not load nominee'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const handleSaveDetails = async () => {
    if (!name.trim() || !email.trim()) { Alert.alert('Error', 'Name and email are required'); return; }
    setSaving(true);
    try {
      await nomineesAPI.update(id, { name: name.trim(), email: email.trim(), phone: phone.trim() || undefined, relationship: relationship || undefined, accessLevel, notifyOnInactivity });
      Alert.alert('✅ Saved', 'Nominee details updated.');
      await load();
    } catch (e: any) { Alert.alert('Error', e.response?.data?.message || 'Could not save'); }
    finally { setSaving(false); }
  };

  const toggleDoc = (docId: string) => {
    const next = new Set(assignedIds);
    if (next.has(docId)) next.delete(docId); else next.add(docId);
    setAssigned(next); setDocsDirty(true);
  };

  const handleSaveDocs = async () => {
    setSavingDocs(true);
    try {
      await nomineesAPI.assignDocuments(id, Array.from(assignedIds));
      Alert.alert('✅ Saved', 'Document access updated.'); setDocsDirty(false);
    } catch { Alert.alert('Error', 'Could not update documents'); }
    finally { setSavingDocs(false); }
  };

  if (loading) return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.loadingCenter}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>Loading nominee…</Text>
      </View>
    </SafeAreaView>
  );

  if (!nominee) return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.loadingCenter}>
        <Text style={{ fontSize: 40 }}>👤</Text>
        <Text style={styles.loadingText}>Nominee not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backPill}>
          <Text style={styles.backPillText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  const isFullAccess = accessLevel === 'full';
  const accent       = isFullAccess ? '#10B981' : colors.warning;
  const initials     = name.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        {/* ── Top nav bar ───────────────────────────────── */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.topBackBtn}>
            <Text style={styles.topBackIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle} numberOfLines={1}>{nominee.name}</Text>
          <TouchableOpacity
            style={[styles.topSaveBtn, (saving || savingDocs) && { opacity: 0.4 }]}
            onPress={activeTab === 'details' ? handleSaveDetails : handleSaveDocs}
            disabled={saving || savingDocs}
          >
            <Text style={styles.topSaveBtnText}>{saving || savingDocs ? 'Saving…' : 'Save'}</Text>
          </TouchableOpacity>
        </View>

        {/* ── Hero profile ──────────────────────────────── */}
        <View style={styles.hero}>
          <View style={[styles.heroAvatar, { backgroundColor: accent + '20', borderColor: accent + '55' }]}>
            <Text style={[styles.heroInitials, { color: accent }]}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroName} numberOfLines={1}>{nominee.name}</Text>
            <Text style={styles.heroEmail} numberOfLines={1}>{nominee.email}</Text>
            {nominee.phone ? <Text style={styles.heroPhone}>📞 {nominee.phone}</Text> : null}
          </View>
          <View style={[styles.accessBadge, { backgroundColor: accent + '15', borderColor: accent + '44' }]}>
            <Text style={[styles.accessBadgeText, { color: accent }]}>
              {isFullAccess ? '🔓 Full' : '🔐 Limited'}
            </Text>
          </View>
        </View>

        {/* ── Tab switcher ──────────────────────────────── */}
        <View style={styles.tabRow}>
          {(['details', 'documents'] as Tab[]).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
              onPress={() => setTab(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabBtnText, activeTab === tab && styles.tabBtnTextActive]}>
                {tab === 'details'
                  ? '✏️  Edit Details'
                  : `📂  Documents ${isFullAccess ? '(All)' : `(${assignedIds.size})`}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ═══════════════════ DETAILS TAB ═══════════════════════════════════ */}
        {activeTab === 'details' && (
          <ScrollView contentContainerStyle={styles.tabContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            {/* Personal info */}
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <View style={styles.card}>
              <Field icon="👤" label="Full Name *" value={name} onChange={setName} />
              <View style={styles.cardDivider} />
              <Field icon="📧" label="Email Address *" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <View style={styles.cardDivider} />
              <Field icon="📞" label="Phone Number" value={phone} onChange={setPhone} keyboardType="phone-pad" autoCapitalize="none" placeholder="+91 XXXXXXXXXX" />
            </View>

            {/* Relationship chips */}
            <Text style={styles.sectionTitle}>Relationship</Text>
            <View style={styles.chipGrid}>
              {RELATIONSHIPS.map(rel => {
                const active = relationship === rel.label;
                return (
                  <TouchableOpacity
                    key={rel.label}
                    style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                    onPress={() => setRelationship(active ? '' : rel.label)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.chipEmoji}>{rel.emoji}</Text>
                    <Text style={[styles.chipText, active && { color: '#000', fontWeight: '800' }]}>{rel.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Access level */}
            <Text style={styles.sectionTitle}>Access Level</Text>
            <View style={styles.accessRow}>
              {ACCESS_LEVELS.map(lvl => {
                const active = accessLevel === lvl.value;
                return (
                  <TouchableOpacity
                    key={lvl.value}
                    style={[styles.accessCard, active && { borderColor: lvl.color, backgroundColor: lvl.color + '12' }]}
                    onPress={() => setAccessLevel(lvl.value as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.accessCardLabel, active && { color: lvl.color }]}>{lvl.label}</Text>
                    <Text style={styles.accessCardDesc}>{lvl.desc}</Text>
                    <View style={[styles.radioRing, active && { borderColor: lvl.color }]}>
                      {active && <View style={[styles.radioDot, { backgroundColor: lvl.color }]} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Notify toggle */}
            <View style={[styles.toggleRow, notifyOnInactivity && { borderColor: colors.primary + '55', backgroundColor: colors.primary + '08' }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.toggleLabel}>Notify on Inactivity</Text>
                <Text style={styles.toggleDesc}>Send access email when Dead Man's Switch triggers</Text>
              </View>
              <Switch
                value={notifyOnInactivity}
                onValueChange={setNotify}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            {/* Save */}
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.5 }]}
              onPress={handleSaveDetails}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving
                ? <ActivityIndicator color="#000" />
                : <><Text style={styles.saveBtnText}>Save Changes</Text><Text style={styles.saveBtnArrow}>→</Text></>
              }
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* ═══════════════════ DOCUMENTS TAB ════════════════════════════════ */}
        {activeTab === 'documents' && (
          <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
            {isFullAccess ? (
              /* Full access — show info card */
              <View style={styles.fullCard}>
                <Text style={styles.fullCardEmoji}>🔓</Text>
                <Text style={styles.fullCardTitle}>Full Vault Access</Text>
                <Text style={styles.fullCardDesc}>
                  This nominee can access all {allDocs.length} document{allDocs.length !== 1 ? 's' : ''} in your vault, including future uploads.{'\n\n'}
                  Switch to <Text style={{ fontWeight: '700', color: colors.warning }}>Limited</Text> in the Details tab to assign specific documents.
                </Text>
              </View>
            ) : (
              <>
                {/* Header row */}
                <View style={styles.docsHeader}>
                  <View>
                    <Text style={styles.docsHeaderTitle}>Select Documents</Text>
                    <Text style={styles.docsHeaderSub}>{assignedIds.size} of {allDocs.length} selected</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      const allSelected = assignedIds.size === allDocs.length;
                      setAssigned(allSelected ? new Set() : new Set(allDocs.map((d: any) => d.id)));
                      setDocsDirty(true);
                    }}
                    style={styles.selectAllBtn}
                  >
                    <Text style={styles.selectAllText}>
                      {assignedIds.size === allDocs.length ? 'Deselect All' : 'Select All'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {allDocs.length === 0 ? (
                  <View style={styles.emptyDocs}>
                    <Text style={styles.emptyDocsIcon}>📂</Text>
                    <Text style={styles.emptyDocsText}>No documents in vault yet.</Text>
                    <Text style={styles.emptyDocsSub}>Upload documents from the Vault tab first.</Text>
                  </View>
                ) : (
                  <View style={styles.docsList}>
                    {allDocs.map((doc: any) => {
                      const catColor  = categoryColors[doc.categories?.slug] || colors.secondary;
                      const isChecked = assignedIds.has(doc.id);
                      return (
                        <TouchableOpacity
                          key={doc.id}
                          style={[styles.docItem, isChecked && { borderColor: colors.primary + '88', backgroundColor: colors.primary + '08' }]}
                          onPress={() => toggleDoc(doc.id)}
                          activeOpacity={0.75}
                        >
                          <View style={[styles.docColorBar, { backgroundColor: catColor }]} />
                          <View style={styles.docMeta}>
                            <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text>
                            <Text style={[styles.docCat, { color: catColor }]}>
                              {doc.categories?.name || 'Other'}{doc.is_sensitive ? ' · 🔒' : ''}{doc.is_encrypted ? ' · 🔐' : ''}
                            </Text>
                          </View>
                          <View style={[styles.checkBox, isChecked && styles.checkBoxOn]}>
                            {isChecked && <Text style={styles.checkMark}>✓</Text>}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Floating save bar */}
                {docsDirty && (
                  <TouchableOpacity
                    style={[styles.saveDocBtn, savingDocs && { opacity: 0.5 }]}
                    onPress={handleSaveDocs}
                    disabled={savingDocs}
                    activeOpacity={0.85}
                  >
                    {savingDocs
                      ? <ActivityIndicator color="#000" />
                      : <Text style={styles.saveBtnText}>
                          Save — {assignedIds.size} doc{assignedIds.size !== 1 ? 's' : ''} assigned
                        </Text>
                    }
                  </TouchableOpacity>
                )}
              </>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: colors.background },
  loadingCenter:{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  loadingText:  { fontSize: 16, color: colors.textSecondary, marginTop: 8 },
  backPill:     { backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: 20, paddingVertical: 10, borderWidth: 1, borderColor: colors.border, marginTop: 8 },
  backPillText: { fontSize: 14, fontWeight: '700', color: colors.primary },

  // Top bar
  topBar:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface, gap: 12 },
  topBackBtn:   { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  topBackIcon:  { fontSize: 18, color: colors.primary, lineHeight: 22 },
  topBarTitle:  { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
  topSaveBtn:   { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, ...shadows.goldGlow },
  topSaveBtnText: { fontSize: 14, fontWeight: '800', color: '#000' },

  // Hero
  hero:         { flexDirection: 'row', alignItems: 'center', gap: 14, padding: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  heroAvatar:   { width: 58, height: 58, borderRadius: 29, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  heroInitials: { fontSize: 22, fontWeight: '900' },
  heroName:     { fontSize: 17, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  heroEmail:    { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  heroPhone:    { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  accessBadge:  { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1 },
  accessBadgeText: { fontSize: 12, fontWeight: '700' },

  // Tabs
  tabRow:       { flexDirection: 'row', backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  tabBtn:       { flex: 1, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: colors.surfaceVariant, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabBtnText:   { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  tabBtnTextActive: { color: '#000' },

  tabContent:   { padding: spacing.lg, gap: 16, paddingBottom: 100 },

  sectionTitle: { fontSize: 11, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: -4 },

  // Card wrapper
  card:         { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 14, ...shadows.card },
  cardDivider:  { height: 1, backgroundColor: colors.border },

  // Relationship chips
  chipGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipEmoji:    { fontSize: 13 },
  chipText:     { fontSize: 13, fontWeight: '600', color: colors.textSecondary },

  // Access level
  accessRow:    { flexDirection: 'row', gap: 12 },
  accessCard:   { flex: 1, backgroundColor: colors.surface, borderRadius: radius.xl, padding: 16, borderWidth: 1.5, borderColor: colors.border, gap: 6, ...shadows.card },
  accessCardLabel: { fontSize: 14, fontWeight: '800', color: colors.text },
  accessCardDesc:  { fontSize: 12, color: colors.textMuted },
  radioRing:    { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end', marginTop: 4 },
  radioDot:     { width: 9, height: 9, borderRadius: 5 },

  // Toggle
  toggleRow:    { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.border },
  toggleLabel:  { fontSize: 15, fontWeight: '700', color: colors.text },
  toggleDesc:   { fontSize: 12, color: colors.textMuted },

  // Save buttons
  saveBtn:      { backgroundColor: colors.primary, borderRadius: radius.xl, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, ...shadows.goldGlow },
  saveDocBtn:   { backgroundColor: colors.primary, borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: 8, ...shadows.goldGlow },
  saveBtnText:  { fontSize: 16, fontWeight: '900', color: '#000' },
  saveBtnArrow: { fontSize: 18, color: '#000', fontWeight: '900' },

  // Full access card
  fullCard:     { backgroundColor: '#10B98112', borderRadius: radius.xl, padding: 28, borderWidth: 1, borderColor: '#10B98144', alignItems: 'center', gap: 12 },
  fullCardEmoji:{ fontSize: 44 },
  fullCardTitle:{ fontSize: 20, fontWeight: '900', color: '#10B981' },
  fullCardDesc: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },

  // Docs tab
  docsHeader:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  docsHeaderTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  docsHeaderSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  selectAllBtn:  { backgroundColor: colors.primary + '18', paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.primary + '33' },
  selectAllText: { fontSize: 13, fontWeight: '800', color: colors.primary },

  docsList: { gap: 8 },
  docItem:  { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.card },
  docColorBar: { width: 4, alignSelf: 'stretch' },
  docMeta:  { flex: 1, paddingVertical: 14, paddingLeft: 12, paddingRight: 4, gap: 3 },
  docTitle: { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  docCat:   { fontSize: 11, fontWeight: '700' },
  checkBox: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  checkBoxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: { color: '#000', fontSize: 14, fontWeight: '900' },

  emptyDocs: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyDocsIcon: { fontSize: 48 },
  emptyDocsText: { fontSize: 17, fontWeight: '700', color: colors.text },
  emptyDocsSub:  { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
