import { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator, Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { nomineesAPI } from '../../services/api';
import { useAuthStore } from '../../store';
import { colors, radius, spacing, categoryColors, shadows } from '../../constants/theme';

const { width } = Dimensions.get('window');

const formatBytes = (b: number) => {
  if (!b) return '';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄', 'image/jpeg': '🖼', 'image/png': '🖼',
  'application/msword': '📝', 'text/plain': '📃',
};
const getIcon = (t?: string) => t ? (FILE_ICONS[t] || '📎') : '📂';

// ── Small stats pill ──────────────────────────────────────────────────────────
function StatPill({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <View style={statStyles.pill}>
      <Text style={statStyles.icon}>{icon}</Text>
      <Text style={statStyles.val}>{value}</Text>
      <Text style={statStyles.lbl}>{label}</Text>
    </View>
  );
}
const statStyles = StyleSheet.create({
  pill: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', paddingVertical: 14, gap: 2 },
  icon: { fontSize: 20 },
  val:  { fontSize: 20, fontWeight: '900', color: colors.text },
  lbl:  { fontSize: 10, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
});

// ── Doc card ──────────────────────────────────────────────────────────────────
function DocCard({ item }: { item: any }) {
  const catColor = categoryColors?.[item.categories?.slug] || colors.secondary;
  const dateStr  = new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const isEnc    = item.is_encrypted;

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: catColor }]}
      onPress={() => router.push(`/vault/${item.id}`)}
      activeOpacity={0.8}
    >
      {/* Colored accent strip */}
      <View style={[styles.cardStrip, { backgroundColor: catColor }]} />

      <View style={styles.cardBody}>
        {/* Icon + title row */}
        <View style={styles.cardRow}>
          <View style={[styles.cardIconBox, { backgroundColor: catColor + '18', borderColor: catColor + '44' }]}>
            <Text style={styles.cardIcon}>{isEnc ? '🔐' : getIcon(item.file_type)}</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={[styles.cardCat, { color: catColor }]}>{item.categories?.name || 'Document'}</Text>
          </View>
          <View style={styles.cardChevron}><Text style={styles.cardChevronIcon}>›</Text></View>
        </View>

        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={1}>{item.description}</Text>
        ) : null}

        {/* Footer */}
        <View style={styles.cardFooter}>
          <Text style={styles.cardDate}>📅 {dateStr}</Text>
          <View style={styles.cardBadgeRow}>
            {isEnc && (
              <View style={styles.encBadge}><Text style={styles.encBadgeText}>🔐 Encrypted</Text></View>
            )}
            {item.is_sensitive && !isEnc && (
              <View style={styles.sensBadge}><Text style={styles.sensBadgeText}>🔒 Sensitive</Text></View>
            )}
            {item.file_size ? <Text style={styles.cardSize}>{formatBytes(item.file_size)}</Text> : null}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function NomineeDashboard() {
  const { user, logout } = useAuthStore();
  const [docs, setDocs]        = useState<any[]>([]);
  const [vaultOwner, setOwner] = useState<any>(null);
  const [loading, setLoading]  = useState(false);
  const [refreshing, setRefresh] = useState(false);
  const headerAnim = useRef(new Animated.Value(0)).current;

  const load = async () => {
    setLoading(true);
    try {
      const res = await nomineesAPI.getMyDocuments();
      setDocs(res.data.data || []);
      setOwner(res.data.vaultOwner);
      Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not load documents');
    } finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefresh(true); await load(); setRefresh(false); };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
    ]);
  };

  const totalDocs = docs.length;
  const encDocs   = docs.filter(d => d.is_encrypted).length;
  const sensDocs  = docs.filter(d => d.is_sensitive).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={docs}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* ── Header ──────────────────────────────────── */}
            <Animated.View style={[styles.headerRow, { opacity: headerAnim }]}>
              <View>
                <Text style={styles.pageTitle}>Inherited Vault</Text>
                <Text style={styles.pageSub}>Read-only access</Text>
              </View>
              <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn} activeOpacity={0.75}>
                <Text style={styles.logoutIcon}>⏻</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* ── Owner banner ─────────────────────────────── */}
            <Animated.View style={[styles.ownerBanner, { opacity: headerAnim }]}>
              <View style={styles.ownerAvatarWrap}>
                <View style={styles.ownerAvatar}>
                  <Text style={styles.ownerAvatarText}>{(vaultOwner?.name || 'V')[0].toUpperCase()}</Text>
                </View>
                <View style={styles.ownerBadgeDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ownerLabel}>Vault belongs to</Text>
                <Text style={styles.ownerName}>{vaultOwner?.name || '…'}</Text>
                <Text style={styles.ownerEmail}>{vaultOwner?.email}</Text>
              </View>
              <View style={styles.nomineeBadge}>
                <Text style={styles.nomineeBadgeText}>🔓 Nominee</Text>
              </View>
            </Animated.View>

            {/* ── Stats row ───────────────────────────────── */}
            <Animated.View style={[styles.statsRow, { opacity: headerAnim }]}>
              <StatPill icon="📂" label="Total" value={totalDocs} />
              <StatPill icon="🔐" label="Encrypted" value={encDocs} />
              <StatPill icon="🔒" label="Sensitive" value={sensDocs} />
            </Animated.View>

            {/* ── Info strip ──────────────────────────────── */}
            <View style={styles.infoStrip}>
              <Text style={styles.infoStripText}>
                👁 View only · You cannot upload, edit, or delete documents
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Assigned Documents</Text>
          </>
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 60 }} />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyBox}>
                <Text style={styles.emptyBoxIcon}>📂</Text>
              </View>
              <Text style={styles.emptyTitle}>No documents yet</Text>
              <Text style={styles.emptySub}>The vault owner has not assigned any documents to you yet.</Text>
            </View>
          )
        }
        renderItem={({ item }) => <DocCard item={item} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 80 },

  // Header
  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.lg, paddingBottom: 16 },
  pageTitle:  { fontSize: 26, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  pageSub:    { fontSize: 12, color: colors.textMuted, marginTop: 2, fontWeight: '600' },
  logoutBtn:  { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  logoutIcon: { fontSize: 18 },

  // Owner banner
  ownerBanner:     { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.primary + '33', padding: 16, marginBottom: 14, ...shadows.card },
  ownerAvatarWrap: { position: 'relative' },
  ownerAvatar:     { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary + '22', borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  ownerAvatarText: { fontSize: 22, fontWeight: '900', color: colors.primary },
  ownerBadgeDot:   { position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: '#10B981', borderWidth: 2, borderColor: colors.background },
  ownerLabel:      { fontSize: 10, color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  ownerName:       { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 2 },
  ownerEmail:      { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  nomineeBadge:    { backgroundColor: colors.primary + '15', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1, borderColor: colors.primary + '33' },
  nomineeBadgeText:{ fontSize: 11, color: colors.primary, fontWeight: '700' },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },

  // Info strip
  infoStrip:     { backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  infoStripText: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', fontWeight: '600' },

  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },

  // Cards
  card:       { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', ...shadows.card },
  cardStrip:  { width: 4 },
  cardBody:   { flex: 1, padding: 14, gap: 8 },
  cardRow:    { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIconBox:{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cardIcon:   { fontSize: 20 },
  cardTitle:  { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  cardCat:    { fontSize: 11, fontWeight: '700' },
  cardChevron:{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceVariant, alignItems: 'center', justifyContent: 'center' },
  cardChevronIcon: { fontSize: 20, color: colors.textMuted, lineHeight: 26 },
  cardDesc:   { fontSize: 13, color: colors.textSecondary, lineHeight: 18, paddingLeft: 56 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 56 },
  cardDate:   { fontSize: 11, color: colors.textMuted },
  cardBadgeRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  cardSize:   { fontSize: 11, color: colors.textMuted },
  encBadge:   { backgroundColor: colors.primaryGlow, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderGold },
  encBadgeText: { fontSize: 10, color: colors.primary, fontWeight: '700' },
  sensBadge:  { backgroundColor: colors.warning + '15', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.full },
  sensBadgeText: { fontSize: 10, color: colors.warning, fontWeight: '700' },

  // Empty
  empty:      { alignItems: 'center', paddingTop: 60, gap: 14 },
  emptyBox:   { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  emptyBoxIcon: { fontSize: 36 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:   { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, maxWidth: 280 },
});
