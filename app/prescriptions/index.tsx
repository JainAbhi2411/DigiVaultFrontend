import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl, Switch,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prescriptionsAPI } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';
import { frequencyConfig } from '../../constants/theme';

function PrescriptionCard({ item, onToggle, onPress, onDelete }: any) {
  const freq    = frequencyConfig?.[item.frequency] || { label: item.frequency || 'Daily' };
  const times: string[] = item.times_of_day || [];
  const accent  = item.color || colors.secondary;
  const today   = new Date();
  const end     = item.end_date ? new Date(item.end_date) : null;
  const daysLeft = end ? Math.ceil((end.getTime() - today.getTime()) / 86400000) : null;

  return (
    <TouchableOpacity
      style={[styles.card, !item.is_active && styles.cardDimmed]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      {/* Color indicator */}
      <View style={[styles.cardBar, { backgroundColor: accent }]} />

      <View style={styles.cardMain}>
        {/* Title row */}
        <View style={styles.titleRow}>
          <Text style={[styles.medName, !item.is_active && { color: colors.textMuted }]} numberOfLines={1}>
            {item.medicine_name}
          </Text>
          <Switch
            value={item.is_active}
            onValueChange={(v) => onToggle(item.id, v)}
            trackColor={{ false: colors.border, true: accent + '88' }}
            thumbColor={item.is_active ? accent : colors.textMuted}
            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
          />
        </View>

        {/* Dosage + Frequency row */}
        <View style={styles.metaRow}>
          {item.dosage   && <Text style={styles.metaTag}>{item.dosage}</Text>}
          {item.dosage   && <Text style={styles.metaDot}>·</Text>}
          <Text style={styles.metaTag}>{freq.label}</Text>
        </View>

        {/* Time badges */}
        {times.length > 0 && (
          <View style={styles.timesRow}>
            {times.map((t) => (
              <View key={t} style={[styles.timeBadge, { borderColor: accent + '55', backgroundColor: accent + '12' }]}>
                <Text style={[styles.timeText, { color: accent }]}>{t}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            {item.start_date}{item.end_date ? ` – ${item.end_date}` : '  (ongoing)'}
          </Text>
          {daysLeft !== null && daysLeft >= 0 && (
            <View style={[styles.daysChip, { backgroundColor: daysLeft <= 3 ? colors.danger + '18' : colors.success + '18' }]}>
              <Text style={[styles.daysText, { color: daysLeft <= 3 ? colors.danger : colors.success }]}>
                {daysLeft}d left
              </Text>
            </View>
          )}
          {item.doctor_name && <Text style={styles.doctor}>Dr. {item.doctor_name}</Text>}
          <TouchableOpacity onPress={() => onDelete(item.id, item.medicine_name)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.removeText}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function PrescriptionsScreen() {
  const [prescriptions, setData] = useState<any[]>([]);
  const [refreshing, setRefresh] = useState(false);

  const load = async () => {
    try { const r = await prescriptionsAPI.getAll(); setData(r.data.data); } catch {}
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefresh(true); await load(); setRefresh(false); };

  const handleToggle = async (id: string, isActive: boolean) => {
    try { await prescriptionsAPI.update(id, { isActive }); load(); }
    catch { Alert.alert('Error', 'Could not update medication'); }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Remove medication', `Stop tracking "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await prescriptionsAPI.delete(id); load(); } },
    ]);
  };

  const active   = prescriptions.filter((p: any) => p.is_active);
  const inactive = prescriptions.filter((p: any) => !p.is_active);
  const doses    = active.reduce((acc: number, p: any) => acc + (p.times_of_day?.length || 0), 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Prescriptions</Text>
          <Text style={styles.pageSub}>{active.length} active · {inactive.length} stopped</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/prescriptions/add')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Stats bar */}
      {prescriptions.length > 0 && (
        <View style={styles.statsBar}>
          {[
            { label: 'Active',       value: active.length,   color: colors.success },
            { label: 'Stopped',      value: inactive.length, color: colors.textMuted },
            { label: 'Daily doses',  value: doses,           color: colors.primary },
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
        data={prescriptions}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <PrescriptionCard
            item={item}
            onToggle={handleToggle}
            onPress={() => router.push({ pathname: '/prescriptions/add', params: { id: item.id } })}
            onDelete={handleDelete}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>✚</Text>
            </View>
            <Text style={styles.emptyTitle}>No medications yet</Text>
            <Text style={styles.emptySub}>Add your prescriptions to track doses and set daily reminders.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/prescriptions/add')} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Add first medication</Text>
            </TouchableOpacity>
            <View style={styles.featureList}>
              {[
                'Multiple alarm times per day',
                'Track start and end dates',
                'Store doctor name and notes',
                'Easily pause or stop medications',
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

      {prescriptions.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/prescriptions/add')} activeOpacity={0.85}>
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
  addBtn:    { backgroundColor: colors.success, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.md },
  addBtnText: { fontSize: 13, fontWeight: '700', color: colors.black },

  statsBar: {
    flexDirection: 'row', backgroundColor: colors.surface,
    marginHorizontal: spacing.lg, marginBottom: 12, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
  },
  statItem:   { flex: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.border },
  statVal:    { fontSize: 20, fontWeight: '800', lineHeight: 24 },
  statLabel:  { fontSize: 10, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  list: { paddingBottom: 100 },

  card: { flexDirection: 'row', backgroundColor: colors.surface },
  cardDimmed: { opacity: 0.55 },
  cardBar:  { width: 3 },
  cardMain: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  medName:  { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1, marginRight: 8 },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaTag: { fontSize: 13, color: colors.textSecondary },
  metaDot: { fontSize: 13, color: colors.textMuted },

  timesRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  timeBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1 },
  timeText:  { fontSize: 12, fontWeight: '600' },

  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  dateText:   { fontSize: 11, color: colors.textMuted, flex: 1 },
  daysChip:   { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  daysText:   { fontSize: 11, fontWeight: '700' },
  doctor:     { fontSize: 11, color: colors.textMuted, fontStyle: 'italic' },
  removeText: { fontSize: 12, color: colors.danger, fontWeight: '500' },

  empty: { alignItems: 'center', paddingTop: 72, paddingHorizontal: spacing.lg, gap: 12 },
  emptyBox:  { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { fontSize: 28, color: colors.success },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:   { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:   { marginTop: 4, backgroundColor: colors.success, paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.lg },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: colors.black },

  featureList: { marginTop: 8, gap: 10, alignSelf: 'stretch' },
  featureRow:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureDot:  { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  featureText: { fontSize: 13, color: colors.textSecondary, flex: 1 },

  fab: {
    position: 'absolute', bottom: 92, right: spacing.lg,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.success, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 28, color: colors.black, fontWeight: '300', lineHeight: 32 },
});
