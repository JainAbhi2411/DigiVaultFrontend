import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Linking, ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { documentsAPI } from '../../services/api';
import { colors, typography, spacing, radius, categoryColors, shadows } from '../../constants/theme';
import PinModal from '../../components/PinModal';
import { usePinStore } from '../../store';
import { verifyPin } from '../../services/pinService';
import { downloadAndDecrypt } from '../../services/encryption';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const formatBytes = (bytes: number) => {
  if (!bytes) return '–';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [doc, setDoc]           = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [pinVisible, setPinVisible] = useState(false);
  const [decrypting, setDecrypting] = useState(false);
  const { isPinUnlocked, isSessionValid, unlockPin, lockPin } = usePinStore();

  const sessionOk = isPinUnlocked && isSessionValid();

  useEffect(() => {
    documentsAPI
      .getOne(id)
      .then((r) => setDoc(r.data.data))
      .catch(() => Alert.alert('Error', 'Could not load document'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleOpen = async () => {
    if (!doc?.signed_url) { Alert.alert('No file', 'This document has no attached file.'); return; }

    if (doc.is_encrypted) {
      if (!sessionOk) { setPinVisible(true); return; }
      await openDecrypted();
    } else {
      Linking.openURL(doc.signed_url).catch(() => Alert.alert('Error', 'Cannot open file'));
    }
  };

  const openDecrypted = async () => {
    if (!doc?.signed_url) return;
    const pin = usePinStore.getState().sessionPin;
    if (!pin) { setPinVisible(true); return; }
    setDecrypting(true);
    try {
      const localUri = await downloadAndDecrypt(doc.signed_url, pin, doc.file_name || 'document');
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(localUri, { mimeType: doc.file_type || 'application/octet-stream' });
      } else {
        Linking.openURL(localUri);
      }
    } catch {
      Alert.alert('Decryption Error', 'Could not decrypt file. Make sure you are using the correct PIN.');
    } finally {
      setDecrypting(false);
    }
  };

  const handlePinSuccess = async (pin: string) => {
    setPinVisible(false);
    const valid = await verifyPin(pin);
    if (!valid) {
      Alert.alert('Wrong PIN', 'The PIN you entered is incorrect.');
      return;
    }
    unlockPin(pin);   // stores pin in session
    await openDecrypted();
  };

  const handleDelete = () => {
    Alert.alert('Delete Document', `Delete "${doc?.title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try { await documentsAPI.delete(id); router.back(); }
          catch { Alert.alert('Error', 'Could not delete document'); }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!doc) {
    return <View style={styles.center}><Text style={styles.loadingText}>Document not found</Text></View>;
  }

  const catColor  = categoryColors[doc.categories?.slug] || colors.primary;
  const isLocked  = doc.is_encrypted && !sessionOk;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <PinModal
        visible={pinVisible}
        mode="verify"
        title="Unlock Document"
        subtitle="Enter your Vault PIN to decrypt and view this file"
        onSuccess={handlePinSuccess}
        onCancel={() => setPinVisible(false)}
      />

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {sessionOk && (
            <TouchableOpacity onPress={() => { lockPin(); usePinStore.setState({ sessionPin: null } as any); }}>
              <Text style={styles.lockText}>🔒 Lock</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleDelete}>
            <Text style={styles.deleteText}>🗑 Delete</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <View style={[styles.heroCard, { borderLeftColor: catColor }]}>
          <View style={[styles.heroIcon, { backgroundColor: catColor + '22' }]}>
            <Text style={styles.heroIconText}>{doc.is_encrypted ? '🔐' : '📄'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.docTitle}>{doc.title}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              {doc.is_sensitive && (
                <View style={styles.sensitiveBadge}><Text style={styles.sensitiveText}>🔒 Sensitive</Text></View>
              )}
              {doc.is_encrypted && (
                <View style={styles.encryptedBadge}>
                  <Text style={styles.encryptedText}>
                    {sessionOk ? '🔓 Unlocked' : '🔐 AES-256 Encrypted'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Locked banner */}
        {isLocked && (
          <TouchableOpacity style={styles.lockedBanner} onPress={() => setPinVisible(true)} activeOpacity={0.8}>
            <Text style={styles.lockedBannerIcon}>🔐</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.lockedBannerTitle}>File is Encrypted</Text>
              <Text style={styles.lockedBannerSub}>Tap to enter your Vault PIN and unlock</Text>
            </View>
            <Text style={styles.lockedBannerArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Category */}
        {doc.categories && (
          <View style={[styles.catBadge, { backgroundColor: catColor + '22', borderColor: catColor + '55' }]}>
            <Text style={[styles.catBadgeText, { color: catColor }]}>{doc.categories.name}</Text>
          </View>
        )}

        {/* Description */}
        {doc.description && (
          <View style={styles.descCard}>
            <Text style={styles.descLabel}>Description</Text>
            <Text style={styles.descText}>{doc.description}</Text>
          </View>
        )}

        {/* Tags */}
        {doc.tags?.length > 0 && (
          <View style={styles.tagsRow}>
            {doc.tags.map((tag: string) => (
              <View key={tag} style={styles.tag}><Text style={styles.tagText}>#{tag}</Text></View>
            ))}
          </View>
        )}

        {/* File info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>File Details</Text>
          {doc.file_name && <InfoRow label="File Name"    value={doc.file_name}     />}
          {doc.file_type && <InfoRow label="Type"         value={doc.file_type}     />}
          {doc.file_size && <InfoRow label="Size"         value={formatBytes(doc.file_size)} />}
          <InfoRow label="Encryption" value={doc.is_encrypted ? 'AES-256-CBC' : 'None'} />
          <InfoRow label="Created"    value={new Date(doc.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
          <InfoRow label="Updated"    value={new Date(doc.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
        </View>

        {/* Open/decrypt button */}
        {doc.file_path && (
          <TouchableOpacity
            style={[styles.openBtn, isLocked && styles.openBtnLocked]}
            onPress={handleOpen}
            activeOpacity={0.8}
            disabled={decrypting}
          >
            {decrypting
              ? <ActivityIndicator color={colors.primary} />
              : <Text style={styles.openBtnText}>
                  {isLocked ? '🔐 Unlock & Open File' : '📂 Open / Preview File'}
                </Text>
            }
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { ...typography.body, color: colors.textSecondary },
  topBar:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  backText:   { color: colors.primary, fontSize: 16 },
  lockText:   { color: colors.warning, fontSize: 14, fontWeight: '700' },
  deleteText: { color: colors.danger, fontSize: 15 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderLeftWidth: 4 },
  heroIcon: { width: 52, height: 52, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
  heroIconText: { fontSize: 28 },
  docTitle: { ...typography.h2, flexShrink: 1 },
  sensitiveBadge:  { backgroundColor: colors.danger + '22', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  sensitiveText:   { fontSize: 11, color: colors.danger, fontWeight: '700' },
  encryptedBadge:  { backgroundColor: colors.primaryGlow, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderGold },
  encryptedText:   { fontSize: 11, color: colors.primary, fontWeight: '700' },

  lockedBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: radius.xl,
    borderWidth: 1.5, borderColor: colors.borderGold,
    padding: spacing.md, ...shadows.goldGlow,
  },
  lockedBannerIcon:  { fontSize: 28 },
  lockedBannerTitle: { fontSize: 15, fontWeight: '800', color: colors.primary },
  lockedBannerSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  lockedBannerArrow: { fontSize: 18, color: colors.primary },

  catBadge:     { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
  catBadgeText: { fontSize: 13, fontWeight: '600' },
  descCard:  { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  descLabel: { ...typography.caption, marginBottom: 4 },
  descText:  { ...typography.body },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag:     { backgroundColor: colors.primary + '18', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  tagText: { ...typography.caption, color: colors.primary },
  section: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.sm, fontWeight: '700', textTransform: 'uppercase' },
  infoRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border + '77' },
  infoLabel:{ ...typography.bodySmall, color: colors.textSecondary },
  infoValue:{ ...typography.bodySmall, color: colors.text, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  openBtn: { backgroundColor: colors.primary + '20', borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.primary + '55' },
  openBtnLocked: { backgroundColor: colors.primaryGlow, borderColor: colors.borderGold, ...shadows.goldGlow },
  openBtnText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
});
