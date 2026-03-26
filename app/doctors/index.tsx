import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl, TextInput as RNTextInput,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doctorsAPI } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

const SPECIALTIES = ['General', 'Cardiologist', 'Dermatologist', 'Neurologist', 'Orthopedic', 'Pediatrician', 'Psychiatrist', 'Other'];

function DoctorCard({ item, onPress, onDelete }: { item: any; onPress: () => void; onDelete: () => void }) {
  const accent = item.color || colors.secondary;
  const initial = item.name?.charAt(0)?.toUpperCase() || 'D';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.78}>
      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: accent + '20', borderColor: accent + '44' }]}>
        <Text style={[styles.avatarText, { color: accent }]}>{initial}</Text>
      </View>

      {/* Info */}
      <View style={styles.cardBody}>
        <View style={styles.nameRow}>
          <Text style={styles.docName}>Dr. {item.name}</Text>
          {item.specialty && (
            <View style={[styles.specialtyPill, { backgroundColor: accent + '15', borderColor: accent + '40' }]}>
              <Text style={[styles.specialtyText, { color: accent }]}>{item.specialty}</Text>
            </View>
          )}
        </View>
        {item.hospital_clinic && (
          <Text style={styles.hospital} numberOfLines={1}>{item.hospital_clinic}</Text>
        )}
        <View style={styles.contactRow}>
          {item.phone && <Text style={styles.contactItem}>📞 {item.phone}</Text>}
          {item.city  && <Text style={styles.contactItem}>📍 {item.city}</Text>}
        </View>
      </View>

      {/* Delete */}
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={onDelete}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={styles.deleteText}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function DoctorsScreen() {
  const [doctors, setDoctors]         = useState<any[]>([]);
  const [search, setSearch]           = useState('');
  const [refreshing, setRefreshing]   = useState(false);
  const [searchFocus, setSearchFocus] = useState(false);

  const load = async () => {
    try {
      const res = await doctorsAPI.getAll();
      setDoctors(res.data.data || []);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not load doctors. Check your connection.');
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Remove Doctor', `Remove Dr. ${name} from your contact book?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await doctorsAPI.delete(id); load(); } },
    ]);
  };

  const filtered = doctors.filter((d) =>
    !search.trim() ||
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.specialty?.toLowerCase().includes(search.toLowerCase()) ||
    d.hospital_clinic?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>My Doctors</Text>
          <Text style={styles.pageSub}>{doctors.length} {doctors.length === 1 ? 'physician' : 'physicians'} saved</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/doctors/add')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[styles.searchWrap, searchFocus && styles.searchFocused]}>
        <Text style={styles.searchIcon}>⌕</Text>
        <RNTextInput
          style={styles.searchInput}
          placeholder="Search by name, specialty…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          onFocus={() => setSearchFocus(true)}
          onBlur={() => setSearchFocus(false)}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => (
          <DoctorCard
            item={item}
            onPress={() => router.push({ pathname: '/doctors/add', params: { id: item.id } })}
            onDelete={() => handleDelete(item.id, item.name)}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Text style={styles.emptyIcon}>◎</Text>
            </View>
            <Text style={styles.emptyTitle}>No doctors yet</Text>
            <Text style={styles.emptySub}>
              Keep your physicians' contact info in one secure place. Access it anytime, even offline.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/doctors/add')} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Add your first doctor</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* FAB */}
      {doctors.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/doctors/add')} activeOpacity={0.85}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: 12 },
  backBtn: { paddingTop: 4 },
  backText: { fontSize: 15, color: colors.primary, fontWeight: '500' },
  pageTitle: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  pageSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  addBtn:    { backgroundColor: colors.secondary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.md },
  addBtnText: { fontSize: 13, fontWeight: '700', color: colors.white },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: spacing.lg, marginBottom: 12,
    backgroundColor: colors.surface, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 2,
    borderWidth: 1, borderColor: colors.border,
  },
  searchFocused: { borderColor: colors.secondary },
  searchIcon:  { fontSize: 18, color: colors.textMuted },
  searchInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 10 },
  clearBtn:    { fontSize: 13, color: colors.textMuted, padding: 4 },

  list: { paddingBottom: 100 },

  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: 14, gap: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '700' },

  cardBody: { flex: 1, gap: 4 },
  nameRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  docName:  { fontSize: 16, fontWeight: '600', color: colors.text },
  specialtyPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, borderWidth: 1 },
  specialtyText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  hospital: { fontSize: 13, color: colors.textSecondary },
  contactRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  contactItem: { fontSize: 12, color: colors.textMuted },

  deleteBtn:  { padding: 4 },
  deleteText: { fontSize: 14, color: colors.danger, fontWeight: '500' },

  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: spacing.lg, gap: 14 },
  emptyIconBox: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  emptyIcon:    { fontSize: 28, color: colors.secondary },
  emptyTitle:   { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:     { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:     { marginTop: 4, backgroundColor: colors.secondary, paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.lg },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },

  fab: {
    position: 'absolute', bottom: 32, right: spacing.lg,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, color: colors.white, fontWeight: '300', lineHeight: 30 },
});
