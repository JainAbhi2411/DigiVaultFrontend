import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  Alert, RefreshControl, TextInput as RNTextInput, ScrollView, Pressable,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { documentsAPI } from '../../services/api';
import { useVaultStore, usePinStore } from '../../store';
import { colors, radius, spacing, categoryColors, shadows } from '../../constants/theme';
import AppDrawer from '../../components/AppDrawer';
import PinModal from '../../components/PinModal';
import { verifyPin } from '../../services/pinService';

const formatBytes = (b: number) => {
  if (!b) return '';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄', 'image/jpeg': '🖼', 'image/png': '🖼', 'image/jpg': '🖼',
  'application/msword': '📝',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
};
function getFileIcon(t?: string) { return t ? (FILE_ICONS[t] || '📎') : '📂'; }

// ── D// ── Doc card ──────────────────────────────
// Props include unlock callback to redirect PIN flow from the card itself
function DocCard({
  item, onDelete, onRequestUnlock,
}: {
  item: any;
  onDelete: () => void;
  onRequestUnlock: (item: any) => void;
}) {
  const { isPinUnlocked, isSessionValid } = usePinStore();
  const sessionOk = isPinUnlocked && isSessionValid();
  const isLocked  = item.is_encrypted && !sessionOk;
  const catColor  = categoryColors?.[item.categories?.slug] || colors.secondary;
  const dateStr   = new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const handlePress = () => {
    if (isLocked) { onRequestUnlock(item); return; }
    router.push(`/vault/${item.id}`);
  };

  return (
    <TouchableOpacity
      style={[styles.docCard, { borderColor: catColor + '28' }, isLocked && styles.docCardLocked]}
      onPress={handlePress}
      activeOpacity={0.75}
    >
      <View style={[styles.docTopBar, { backgroundColor: isLocked ? colors.textMuted : catColor }]} />
      <View style={styles.docContent}>
        <View style={styles.docRow}>
          <View style={[styles.docIconBox, { backgroundColor: catColor + '18', borderColor: catColor + '44' }]}>
            <Text style={styles.docIcon}>{isLocked ? '🔐' : getFileIcon(item.file_type)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.docTitle} numberOfLines={1}>{item.title}</Text>
            <View style={styles.docMeta}>
              {isLocked
                ? <Text style={styles.maskText}>●●●●● ●●●</Text>
                : (
                  <>
                    <Text style={[styles.docCat, { color: catColor }]}>{item.categories?.name || 'Other'}</Text>
                    {item.is_sensitive && <Text style={styles.docSens}>· Sensitive</Text>}
                    {item.file_name    && <Text style={styles.docSize}>· {formatBytes(item.file_size)}</Text>}
                  </>
                )
              }
            </View>
          </View>
          {!isLocked && (
            <TouchableOpacity onPress={onDelete} hitSlop={{ top: 12, bottom: 12, left: 12, right: 4 }}>
              <Text style={styles.docDelete}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {isLocked ? (
          <View style={styles.lockedOverlay}>
            <Text style={styles.lockedOverlayText}>🔒 Tap to unlock with Vault PIN</Text>
          </View>
        ) : (
          <>
            {item.description ? <Text style={styles.docDesc} numberOfLines={1}>{item.description}</Text> : null}
            <View style={styles.docFooter}>
              <Text style={styles.docDate}>{dateStr}</Text>
              {item.is_encrypted
                ? <View style={styles.encBadge}><Text style={styles.encBadgeText}>🔓 Encrypted</Text></View>
                : item.is_sensitive && <View style={styles.sensBox}><Text style={styles.sensText}>🔒 Sensitive</Text></View>
              }
            </View>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ── Category filter modal ─────────────────────────────────────
function CategoryModal({
  visible, onClose, categories, activeId, onSelect,
}: {
  visible: boolean; onClose: () => void;
  categories: any[]; activeId: string | null;
  onSelect: (cat: any) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
          {/* Handle bar */}
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Filter by Category</Text>
          <Text style={styles.sheetSub}>Select a category to narrow your documents</Text>

          <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false} bounces={false}>
            {/* All */}
            <TouchableOpacity
              style={[styles.sheetItem, !activeId && styles.sheetItemActive]}
              onPress={() => onSelect(null)}
              activeOpacity={0.75}
            >
              <View style={[styles.sheetIconBox, { backgroundColor: colors.secondary + '18', borderColor: colors.secondary + '44' }]}>
                <Text style={styles.sheetItemEmoji}>🗂</Text>
              </View>
              <Text style={[styles.sheetItemText, !activeId && { color: colors.secondary, fontWeight: '800' }]}>
                All Categories
              </Text>
              {!activeId && <Text style={[styles.sheetCheck, { color: colors.secondary }]}>✓</Text>}
            </TouchableOpacity>

            {categories.map((cat) => {
              const active = activeId === cat.id;
              const color  = categoryColors?.[cat.slug] || colors.secondary;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.sheetItem, active && { backgroundColor: color + '0C' }]}
                  onPress={() => onSelect(cat)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.sheetIconBox, { backgroundColor: color + '18', borderColor: color + '44' }]}>
                    <View style={[styles.sheetDot, { backgroundColor: color }]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sheetItemText, active && { color, fontWeight: '800' }]}>{cat.name}</Text>
                    {cat.documentCount > 0 && (
                      <Text style={styles.sheetItemCount}>{cat.documentCount} document{cat.documentCount !== 1 ? 's' : ''}</Text>
                    )}
                  </View>
                  {active && <Text style={[styles.sheetCheck, { color }]}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.sheetCloseBtnText}>Done</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function VaultScreen() {
  const { documents, setDocuments, categories, setCategories } = useVaultStore();
  const { unlockPin } = usePinStore();
  const [search, setSearch]           = useState('');
  const [activeCategory, setCategory] = useState<string | null>(null);
  const [activeCatName, setActiveCatName] = useState('');
  const [refreshing, setRefreshing]   = useState(false);
  const [loading, setLoading]         = useState(false);
  const [searchFocus, setSearchFocus] = useState(false);
  const [modalOpen, setModalOpen]     = useState(false);
  const [drawerOpen, setDrawerOpen]   = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pendingItem, setPendingItem]         = useState<any>(null);

  const handleRequestUnlock = (item: any) => {
    setPendingItem(item);
    setPinModalVisible(true);
  };

  const handlePinSuccess = async (pin: string) => {
    setPinModalVisible(false);
    const { verifyPin: verify } = await import('../../services/pinService');
    const valid = await verify(pin);
    if (!valid) {
      Alert.alert('Wrong PIN', 'The PIN you entered is incorrect.');
      return;
    }
    unlockPin(pin);
    if (pendingItem) {
      setPendingItem(null);
      router.push(`/vault/${pendingItem.id}`);
    }
  };

  const selectCategory = (cat: any) => {
    const id = cat?.id || null;
    setCategory(id);
    setActiveCatName(cat?.name || '');
    setModalOpen(false);
    load(id || undefined, search || undefined);
  };

  const load = async (catId?: string, q?: string) => {
    setLoading(true);
    try {
      const params: any = {};
      if (catId) params.category = catId;
      if (q)     params.search   = q;
      const [docsRes, catsRes] = await Promise.all([
        documentsAPI.getAll(params),
        documentsAPI.getCategories(),
      ]);
      setDocuments(docsRes.data.data);
      setCategories(catsRes.data.data);
    } catch {} finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await load(activeCategory || undefined, search || undefined);
    setRefreshing(false);
  };

  const handleSearch = (t: string) => {
    setSearch(t);
    clearTimeout((handleSearch as any)._t);
    (handleSearch as any)._t = setTimeout(() => load(activeCategory || undefined, t || undefined), 420);
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete document', `"${title}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { await documentsAPI.delete(id); load(activeCategory || undefined, search || undefined); },
      },
    ]);
  };

  const filterActive = activeCategory !== null;
  const sensCount    = (documents || []).filter((d: any) => d.is_sensitive).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <PinModal
        visible={pinModalVisible}
        mode="verify"
        title="Unlock Document"
        subtitle="Enter your Vault PIN to reveal this document"
        onSuccess={handlePinSuccess}
        onCancel={() => { setPinModalVisible(false); setPendingItem(null); }}
      />

      <CategoryModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories || []}
        activeId={activeCategory}
        onSelect={selectCategory}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.hamburger} onPress={() => setDrawerOpen(true)} activeOpacity={0.7}>
          <View style={styles.hLine} />
          <View style={[styles.hLine, { width: 14 }]} />
          <View style={[styles.hLine, { width: 18 }]} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.pageTitle}>My Vault</Text>
          <Text style={styles.pageSub}>
            {(documents || []).length} doc{(documents || []).length !== 1 ? 's' : ''}
            {sensCount > 0 ? `  ·  ${sensCount} sensitive` : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.uploadBtn} onPress={() => router.push('/vault/upload')} activeOpacity={0.8}>
          <Text style={styles.uploadText}>+ Upload</Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={[styles.searchRow, searchFocus && styles.searchRowFocused]}>
        <Text style={styles.searchIcon}>⌕</Text>
        <RNTextInput
          style={styles.searchInput}
          placeholder="Search documents…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={handleSearch}
          onFocus={() => setSearchFocus(true)}
          onBlur={() => setSearchFocus(false)}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); load(activeCategory || undefined); }}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
        <View style={styles.divider} />
        {/* Filter trigger inside search bar */}
        <TouchableOpacity
          style={[styles.filterPill, filterActive && { backgroundColor: colors.secondary + '20', borderColor: colors.secondary }]}
          onPress={() => setModalOpen(true)}
          activeOpacity={0.75}
        >
          <Text style={styles.filterIcon}>⊟</Text>
          <Text style={[styles.filterPillText, filterActive && { color: colors.secondary, fontWeight: '800' }]}>
            {filterActive ? activeCatName : 'Filter'}
          </Text>
          {filterActive && (
            <TouchableOpacity onPress={() => selectCategory(null)} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
              <Text style={[styles.filterClear, { color: colors.secondary }]}>✕</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </View>

      {/* Document list */}
      <FlatList
        data={documents || []}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyBox}><Text style={styles.emptyBoxIcon}>⊞</Text></View>
            <Text style={styles.emptyTitle}>{loading ? 'Loading…' : 'No documents found'}</Text>
            <Text style={styles.emptySub}>
              {loading ? '' : 'Upload encrypted documents — identity, medical, property, and more.'}
            </Text>
            {!loading && (
              <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/vault/upload')} activeOpacity={0.8}>
                <Text style={styles.emptyBtnText}>Upload first document</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <DocCard
            item={item}
            onDelete={() => handleDelete(item.id, item.title)}
            onRequestUnlock={handleRequestUnlock}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  // Header
  header:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 12 },
  hamburger:  { gap: 5, justifyContent: 'center', padding: 4 },
  hLine:      { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.text },
  pageTitle:  { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  pageSub:    { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  uploadBtn:  { backgroundColor: colors.secondary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.lg, ...shadows.blueGlow },
  uploadText: { fontSize: 13, fontWeight: '800', color: colors.white },

  // Search row
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border,
    marginHorizontal: spacing.lg, marginBottom: 14,
    paddingLeft: 14, paddingRight: 6,
  },
  searchRowFocused: { borderColor: colors.secondary },
  searchIcon:  { fontSize: 18, color: colors.textMuted },
  searchInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 14, paddingHorizontal: 8 },
  clearBtn:    { fontSize: 12, color: colors.textMuted, padding: 6 },
  divider:     { width: 1, height: 22, backgroundColor: colors.border, marginHorizontal: 4 },
  filterPill:  { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, marginRight: 2 },
  filterIcon:  { fontSize: 13, color: colors.textMuted },
  filterPillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  filterClear: { fontSize: 11, fontWeight: '800', paddingLeft: 2 },

  // Modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet:    { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: 34, paddingTop: 12, maxHeight: '80%' },
  sheetHandle:   { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 20 },
  sheetTitle:    { fontSize: 20, fontWeight: '800', color: colors.text, paddingHorizontal: spacing.lg, letterSpacing: -0.5 },
  sheetSub:      { fontSize: 13, color: colors.textMuted, paddingHorizontal: spacing.lg, marginTop: 4, marginBottom: 16 },
  sheetList:     { paddingHorizontal: spacing.lg },
  sheetItem:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 14, borderRadius: radius.xl, paddingHorizontal: 10, marginBottom: 2 },
  sheetItemActive: { backgroundColor: colors.secondaryGlow },
  sheetIconBox:  { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheetItemEmoji:{ fontSize: 20 },
  sheetDot:      { width: 14, height: 14, borderRadius: 7 },
  sheetItemText: { fontSize: 15, fontWeight: '600', color: colors.text },
  sheetItemCount:{ fontSize: 12, color: colors.textMuted, marginTop: 1 },
  sheetCheck:    { fontSize: 18, fontWeight: '800' },
  sheetCloseBtn: { marginHorizontal: spacing.lg, marginTop: 18, backgroundColor: colors.secondary, paddingVertical: 15, borderRadius: radius.xl, alignItems: 'center', ...shadows.blueGlow },
  sheetCloseBtnText: { fontSize: 15, fontWeight: '800', color: colors.white },

  list: { paddingHorizontal: spacing.lg, paddingBottom: 110 },

  // Doc card
  docCard:    { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden', ...shadows.card },
  docCardLocked: { borderColor: colors.border, opacity: 0.92 },
  docTopBar:  { height: 3 },
  docContent: { padding: 14, gap: 8 },
  docRow:     { flexDirection: 'row', alignItems: 'center', gap: 12 },
  docIconBox: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  docIcon:    { fontSize: 20 },
  docTitle:   { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  docMeta:    { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 2 },
  docCat:     { fontSize: 11, fontWeight: '700' },
  docSens:    { fontSize: 11, color: colors.warning },
  docSize:    { fontSize: 11, color: colors.textMuted },
  docDelete:  { fontSize: 12, color: colors.textMuted, padding: 6 },
  docDesc:    { fontSize: 13, color: colors.textSecondary, lineHeight: 18, paddingLeft: 56 },
  docFooter:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 56 },
  docDate:    { fontSize: 11, color: colors.textMuted },
  sensBox:    { backgroundColor: colors.warning + '15', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  sensText:   { fontSize: 10, color: colors.warning, fontWeight: '700' },
  maskText:   { fontSize: 13, color: colors.textMuted, letterSpacing: 2 },
  lockedOverlay: { marginTop: 4, paddingLeft: 56 },
  lockedOverlayText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  encBadge:   { backgroundColor: colors.primaryGlow, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderGold },
  encBadgeText: { fontSize: 10, color: colors.primary, fontWeight: '700' },

  // Empty
  empty:        { alignItems: 'center', paddingTop: 80, paddingHorizontal: spacing.lg, gap: 14 },
  emptyBox:     { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  emptyBoxIcon: { fontSize: 32, color: colors.secondary },
  emptyTitle:   { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:     { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:     { marginTop: 4, backgroundColor: colors.secondary, paddingHorizontal: 28, paddingVertical: 13, borderRadius: radius.xl, ...shadows.blueGlow },
  emptyBtnText: { fontSize: 14, fontWeight: '800', color: colors.white },
});
