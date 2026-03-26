import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  Alert, RefreshControl, TextInput as RNTextInput, ScrollView, Pressable,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { secretsAPI } from '../../services/api';
import { colors, radius, spacing, shadows } from '../../constants/theme';
import AppDrawer from '../../components/AppDrawer';

const TYPE_META: Record<string, { color: string; emoji: string; label: string }> = {
  diary:   { color: colors.primary,   emoji: '📔', label: 'Diary'    },
  secret:  { color: colors.danger,    emoji: '🤫', label: 'Secret'   },
  note:    { color: colors.secondary, emoji: '📝', label: 'Note'     },
  letter:  { color: '#8B5CF6',        emoji: '✉️', label: 'Letter'   },
  thought: { color: '#10B981',        emoji: '💭', label: 'Thought'  },
};

const MOOD_EMOJI: Record<string, string> = {
  happy: '😊', grateful: '🙏', neutral: '😐', anxious: '😰', sad: '😢', angry: '😤', excited: '🤩',
};

const FILTER_OPTIONS = [
  { key: 'diary',   label: 'Diary',    emoji: '📔', desc: 'Personal diary entries'  },
  { key: 'secret',  label: 'Secrets',  emoji: '🤫', desc: 'Private thoughts & notes' },
  { key: 'note',    label: 'Notes',    emoji: '📝', desc: 'Quick notes & memos'      },
  { key: 'letter',  label: 'Letters',  emoji: '✉️', desc: 'Letters to someone'       },
  { key: 'thought', label: 'Thoughts', emoji: '💭', desc: 'Fleeting thoughts'        },
];

// ── Entry card ───────────────────────────────────────────────
function EntryCard({ item, onPress, onDelete }: { item: any; onPress: () => void; onDelete: () => void }) {
  const meta    = TYPE_META[item.type] || { color: colors.textMuted, emoji: '✦', label: item.type };
  const preview = item.content?.slice(0, 100)?.replace(/\n/g, ' ') || 'No content';
  const date    = new Date(item.updated_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const mood    = item.mood ? MOOD_EMOJI[item.mood] : null;

  return (
    <TouchableOpacity style={[styles.card, { borderColor: meta.color + '28' }]} onPress={onPress} activeOpacity={0.78}>
      <View style={[styles.cardBar, { backgroundColor: meta.color }]} />
      <View style={styles.cardInner}>
        <View style={styles.cardTopRow}>
          <View style={[styles.cardEmojiBox, { backgroundColor: meta.color + '15', borderColor: meta.color + '44' }]}>
            <Text style={styles.cardEmoji}>{meta.emoji}</Text>
          </View>
          <View style={[styles.typePill, { backgroundColor: meta.color + '18', borderColor: meta.color + '40' }]}>
            <Text style={[styles.typePillText, { color: meta.color }]}>{meta.label}</Text>
          </View>
          {mood && <Text style={styles.moodEmoji}>{mood}</Text>}
          {item.is_locked && (
            <View style={styles.lockedBadge}><Text style={styles.lockedText}>🔒 Locked</Text></View>
          )}
          <View style={{ flex: 1 }} />
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 12, bottom: 12, left: 16, right: 4 }}>
            <Text style={styles.deleteIcon}>✕</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.cardPreview} numberOfLines={2}>{preview}</Text>
        <Text style={styles.cardDate}>{date}</Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Type filter modal ─────────────────────────────────────────
function TypeModal({
  visible, onClose, activeType, onSelect,
}: {
  visible: boolean; onClose: () => void;
  activeType: string; onSelect: (key: string) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Filter by Type</Text>
          <Text style={styles.sheetSub}>What kind of entries do you want to see?</Text>

          <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false} bounces={false}>
            {/* All types */}
            <TouchableOpacity
              style={[styles.sheetItem, activeType === '' && styles.sheetItemActiveAll]}
              onPress={() => onSelect('')}
              activeOpacity={0.75}
            >
              <View style={[styles.sheetIconBox, { backgroundColor: colors.primaryGlow, borderColor: colors.borderGold }]}>
                <Text style={styles.sheetItemEmoji}>✦</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetItemText, activeType === '' && { color: colors.primary, fontWeight: '800' }]}>
                  All Types
                </Text>
                <Text style={styles.sheetItemDesc}>Show all entry types</Text>
              </View>
              {activeType === '' && <Text style={[styles.sheetCheck, { color: colors.primary }]}>✓</Text>}
            </TouchableOpacity>

            {FILTER_OPTIONS.map((opt) => {
              const active = activeType === opt.key;
              const color  = TYPE_META[opt.key]?.color || colors.primary;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.sheetItem, active && { backgroundColor: color + '0C' }]}
                  onPress={() => onSelect(opt.key)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.sheetIconBox, { backgroundColor: color + '18', borderColor: color + '44' }]}>
                    <Text style={styles.sheetItemEmoji}>{opt.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sheetItemText, active && { color, fontWeight: '800' }]}>{opt.label}</Text>
                    <Text style={styles.sheetItemDesc}>{opt.desc}</Text>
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

export default function DiaryScreen() {
  const [secrets, setSecrets]         = useState<any[]>([]);
  const [activeType, setType]         = useState('');
  const [search, setSearch]           = useState('');
  const [refreshing, setRefresh]      = useState(false);
  const [searchFocus, setSearchFocus] = useState(false);
  const [modalOpen, setModalOpen]     = useState(false);
  const [drawerOpen, setDrawerOpen]   = useState(false);

  const selectType = (key: string) => {
    setType(key);
    setModalOpen(false);
    load(key, search);
  };

  const load = async (type = activeType, q = search) => {
    try {
      const params: any = {};
      if (type)     params.type   = type;
      if (q.trim()) params.search = q.trim();
      const res = await secretsAPI.getAll(params);
      setSecrets(res.data.data);
    } catch {}
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefresh(true); await load(); setRefresh(false); };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete entry', `"${title}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await secretsAPI.delete(id); load(); } },
    ]);
  };

  const filterActive   = activeType !== '';
  const activeTypeMeta = TYPE_META[activeType];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <TypeModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        activeType={activeType}
        onSelect={selectType}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.hamburger} onPress={() => setDrawerOpen(true)} activeOpacity={0.7}>
          <View style={styles.hLine} />
          <View style={[styles.hLine, { width: 14 }]} />
          <View style={[styles.hLine, { width: 18 }]} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.pageTitle}>My Diary</Text>
          <Text style={styles.pageSub}>{secrets.length} private {secrets.length === 1 ? 'entry' : 'entries'}</Text>
        </View>
        <TouchableOpacity style={styles.writeBtn} onPress={() => router.push('/secrets/write')} activeOpacity={0.8}>
          <Text style={styles.writeBtnText}>✦ Write</Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={[styles.searchRow, searchFocus && styles.searchRowFocused]}>
        <Text style={styles.searchIcon}>⌕</Text>
        <RNTextInput
          style={styles.searchInput}
          placeholder="Search entries…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={(t) => { setSearch(t); load(activeType, t); }}
          onFocus={() => setSearchFocus(true)}
          onBlur={() => setSearchFocus(false)}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); load(activeType, ''); }}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
        <View style={styles.divider} />
        <TouchableOpacity
          style={[
            styles.filterPill,
            filterActive && { backgroundColor: (activeTypeMeta?.color || colors.primary) + '20', borderColor: activeTypeMeta?.color || colors.primary },
          ]}
          onPress={() => setModalOpen(true)}
          activeOpacity={0.75}
        >
          <Text style={styles.filterIcon}>{filterActive ? activeTypeMeta?.emoji : '⊟'}</Text>
          <Text style={[styles.filterPillText, filterActive && { color: activeTypeMeta?.color, fontWeight: '800' }]}>
            {filterActive ? activeTypeMeta?.label : 'Filter'}
          </Text>
          {filterActive && (
            <TouchableOpacity onPress={() => selectType('')} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
              <Text style={[styles.filterClear, { color: activeTypeMeta?.color }]}>✕</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </View>

      {/* Entry list */}
      <FlatList
        data={secrets}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <EntryCard
            item={item}
            onPress={() => router.push({ pathname: '/secrets/write', params: { id: item.id } })}
            onDelete={() => handleDelete(item.id, item.title)}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}><Text style={styles.emptyIconGlyph}>✦</Text></View>
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptySub}>
              Your diary, secrets, thoughts and letters — all encrypted, just for you.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/secrets/write')} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Write your first entry</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* FAB */}
      {secrets.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/secrets/write')} activeOpacity={0.85}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 12 },
  hamburger: { gap: 5, justifyContent: 'center', padding: 4 },
  hLine:     { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.text },
  pageTitle: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  pageSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  writeBtn:  { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.lg, ...shadows.goldGlow },
  writeBtnText: { fontSize: 13, fontWeight: '800', color: colors.black },

  // Search row
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border,
    marginHorizontal: spacing.lg, marginBottom: 14,
    paddingLeft: 14, paddingRight: 6,
  },
  searchRowFocused: { borderColor: colors.primary },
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
  sheetItemActiveAll: { backgroundColor: colors.primaryGlow },
  sheetIconBox:  { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheetItemEmoji: { fontSize: 20 },
  sheetItemText:  { fontSize: 15, fontWeight: '600', color: colors.text },
  sheetItemDesc:  { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  sheetCheck:     { fontSize: 18, fontWeight: '800' },
  sheetCloseBtn:  { marginHorizontal: spacing.lg, marginTop: 18, backgroundColor: colors.primary, paddingVertical: 15, borderRadius: radius.xl, alignItems: 'center', ...shadows.goldGlow },
  sheetCloseBtnText: { fontSize: 15, fontWeight: '800', color: colors.black },

  list: { paddingHorizontal: spacing.lg, paddingBottom: 110 },

  card:        { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden', ...shadows.card },
  cardBar:     { width: 4 },
  cardInner:   { flex: 1, padding: 14, gap: 7 },
  cardTopRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardEmojiBox:{ width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cardEmoji:   { fontSize: 16 },
  typePill:    { paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1 },
  typePillText:{ fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  moodEmoji:   { fontSize: 16 },
  lockedBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.warning + '18' },
  lockedText:  { fontSize: 10, color: colors.warning, fontWeight: '700' },
  deleteIcon:  { fontSize: 12, color: colors.textMuted, padding: 4 },
  cardTitle:   { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  cardPreview: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  cardDate:    { fontSize: 11, color: colors.textMuted },

  empty:        { alignItems: 'center', paddingTop: 80, paddingHorizontal: spacing.lg, gap: 14 },
  emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryGlow, borderWidth: 1.5, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center' },
  emptyIconGlyph:{ fontSize: 32, color: colors.primary },
  emptyTitle:   { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:     { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:     { marginTop: 4, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 13, borderRadius: radius.xl, ...shadows.goldGlow },
  emptyBtnText: { fontSize: 14, fontWeight: '800', color: colors.black },

  fab:     { position: 'absolute', bottom: 96, right: spacing.lg, width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.goldGlow },
  fabText: { fontSize: 28, color: colors.black, fontWeight: '300', lineHeight: 32 },
});
