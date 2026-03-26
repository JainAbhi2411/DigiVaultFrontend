import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { nomineesAPI } from '../../services/api';
import { useVaultStore } from '../../store';
import { colors, radius, spacing } from '../../constants/theme';

const ACCESS_LABELS: Record<string, { label: string; accent: string }> = {
  full:    { label: 'Full access',    accent: colors.success },
  limited: { label: 'Limited access', accent: colors.warning },
};

function NomineeRow({ item, onPress, onDelete }: { item: any; onPress: () => void; onDelete: () => void }) {
  const access   = ACCESS_LABELS[item.access_level] || ACCESS_LABELS.limited;
  const initials = item.name.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase();

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.78}>
      {/* Avatar */}
      <View style={[styles.avatar, { borderColor: access.accent + '55', backgroundColor: access.accent + '14' }]}>
        <Text style={[styles.avatarText, { color: access.accent }]}>{initials}</Text>
      </View>

      {/* Info */}
      <View style={styles.rowInfo}>
        <View style={styles.rowTitleLine}>
          <Text style={styles.nomineeName} numberOfLines={1}>{item.name}</Text>
          <View style={[styles.accessPill, { backgroundColor: access.accent + '18', borderColor: access.accent + '44' }]}>
            <Text style={[styles.accessPillText, { color: access.accent }]}>{access.label}</Text>
          </View>
        </View>
        <Text style={styles.nomineeContact} numberOfLines={1}>{item.email}</Text>
        {item.phone ? <Text style={styles.nomineeContact}>{item.phone}</Text> : null}
        {item.relationship ? (
          <Text style={styles.nomineeRel}>{item.relationship}{item.notify_on_inactivity ? ' · Notified on inactivity' : ''}</Text>
        ) : null}
      </View>

      {/* Delete */}
      <TouchableOpacity onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={styles.deleteBtn}>
        <Text style={styles.deleteTxt}>Remove</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function NomineesScreen() {
  const { nominees, setNominees } = useVaultStore();
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try { const res = await nomineesAPI.getAll(); setNominees(res.data.data); } catch {}
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Remove nominee', `"${name}" will lose access to your vault.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await nomineesAPI.remove(id); load(); } },
    ]);
  };

  const full    = nominees.filter((n: any) => n.access_level === 'full').length;
  const limited = nominees.filter((n: any) => n.access_level !== 'full').length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Nominees</Text>
          <Text style={styles.pageSub}>{nominees.length} trusted {nominees.length === 1 ? 'person' : 'people'}</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/nominees/add')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Stats bar */}
      {nominees.length > 0 && (
        <View style={styles.statsBar}>
          {[
            { label: 'Full access',    value: full,    color: colors.success },
            { label: 'Limited access', value: limited, color: colors.warning },
            { label: 'Total',          value: nominees.length, color: colors.primary },
          ].map((s, i) => (
            <View key={s.label} style={[styles.statItem, i > 0 && styles.statBorder]}>
              <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* List */}
      <FlatList
        data={nominees}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item }) => (
          <NomineeRow
            item={item}
            onPress={() => router.push(`/nominees/${item.id}`)}
            onDelete={() => handleDelete(item.id, item.name)}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>◎</Text>
            </View>
            <Text style={styles.emptyTitle}>No nominees yet</Text>
            <Text style={styles.emptySub}>Add trusted family, friends, or advisors who can access your vault in emergencies or after you're gone.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/nominees/add')} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Add first nominee</Text>
            </TouchableOpacity>
            {/* What nominees can do */}
            <View style={styles.featureList}>
              {[
                'Access documents you assign to them',
                'File emergency access requests',
                'Be notified if Dead Man\'s Switch triggers',
                'Full-access nominees see everything',
              ].map((f) => (
                <View key={f} style={styles.featureRow}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
        }
      />

      {nominees.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/nominees/add')} activeOpacity={0.85}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  pageTitle: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  pageSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  addBtn:    { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.md },
  addBtnText: { fontSize: 13, fontWeight: '700', color: colors.black },

  statsBar: { flexDirection: 'row', backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginBottom: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statItem:   { flex: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.border },
  statVal:    { fontSize: 20, fontWeight: '800', lineHeight: 24 },
  statLabel:  { fontSize: 10, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },

  list: { paddingBottom: 100 },

  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: 14, gap: 12 },
  avatar:     { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800' },
  rowInfo:    { flex: 1, gap: 3 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nomineeName:  { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1 },
  accessPill:   { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, borderWidth: 1 },
  accessPillText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  nomineeContact: { fontSize: 12, color: colors.textMuted },
  nomineeRel:     { fontSize: 11, color: colors.textMuted, fontStyle: 'italic' },
  deleteBtn: { paddingLeft: 8 },
  deleteTxt: { fontSize: 12, color: colors.danger, fontWeight: '500' },

  empty: { alignItems: 'center', paddingTop: 72, paddingHorizontal: spacing.lg, gap: 12 },
  emptyBox:  { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { fontSize: 28, color: colors.primary },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:   { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:   { marginTop: 4, backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.lg },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: colors.black },

  featureList: { marginTop: 8, gap: 10, alignSelf: 'stretch' },
  featureRow:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureDot:  { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  featureText: { fontSize: 13, color: colors.textSecondary, flex: 1 },

  fab: {
    position: 'absolute', bottom: 92, right: spacing.lg,
    width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 28, color: colors.black, fontWeight: '300', lineHeight: 32 },
});
