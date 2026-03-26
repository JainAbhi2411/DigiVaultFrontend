import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, RefreshControl, Animated, Dimensions, Linking,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { medicalReportsAPI } from '../../services/api';
import { colors, radius, spacing, shadows } from '../../constants/theme';

const { width: W } = Dimensions.get('window');

// ── helpers ───────────────────────────────────────────────────────────────────
const TYPE_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  'Blood Test':     { icon: '🩸', color: '#EF4444', label: 'Blood Test'     },
  'X-Ray':          { icon: '🔬', color: '#3B82F6', label: 'X-Ray'          },
  'MRI':            { icon: '🧲', color: '#8B5CF6', label: 'MRI'            },
  'CT Scan':        { icon: '🔭', color: '#06B6D4', label: 'CT Scan'        },
  'Ultrasound':     { icon: '📡', color: '#10B981', label: 'Ultrasound'     },
  'ECG':            { icon: '❤️', color: '#F43F5E', label: 'ECG'            },
  'Prescription':   { icon: '💊', color: '#F59E0B', label: 'Prescription'   },
  'Discharge':      { icon: '🏥', color: '#64748B', label: 'Discharge'      },
  'Vaccination':    { icon: '💉', color: '#22C55E', label: 'Vaccination'    },
  'Other':          { icon: '📋', color: '#C8980A', label: 'Other'          },
};
const getType = (t: string) => TYPE_CONFIG[t] || TYPE_CONFIG['Other'];

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtMonthYear = (s: string) =>
  new Date(s).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

function fileExt(item: any) {
  return ((item.file_name || '').split('.').pop() || '').toLowerCase();
}

// Group reports by month-year for the timeline
function groupByMonth(reports: any[]) {
  const groups: Record<string, any[]> = {};
  for (const r of reports) {
    const d = r.report_date || r.created_at;
    const key = new Date(d).toISOString().slice(0, 7); // YYYY-MM
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
}

// ── Animated timeline node ────────────────────────────────────────────────────
function TimelineNode({ color, isFirst }: { color: string; isFirst: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!isFirst) return;
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.4, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,   duration: 900, useNativeDriver: true }),
    ])).start();
  }, []);
  return (
    <View style={[tn.outer, { borderColor: color + '44' }]}>
      {isFirst && <Animated.View style={[tn.pulse, { backgroundColor: color + '22', transform: [{ scale: pulse }] }]} />}
      <View style={[tn.dot, { backgroundColor: color }]} />
    </View>
  );
}
const tn = StyleSheet.create({
  outer: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  pulse: { position: 'absolute', width: 22, height: 22, borderRadius: 11 },
  dot:   { width: 9, height: 9, borderRadius: 5 },
});

// ── Report timeline card ──────────────────────────────────────────────────────
function ReportCard({ item, onPress, onDelete, isFirst }: { item: any; onPress: () => void; onDelete: () => void; isFirst: boolean }) {
  const typeConf = getType(item.report_type || 'Other');
  const docName  = item.doctors?.name || item.doctor_name || null;
  const ext      = fileExt(item);
  const date     = fmtDate(item.report_date || item.created_at);
  const slideX   = useRef(new Animated.Value(30)).current;
  const opacity  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideX,  { toValue: 0, duration: 420, delay: isFirst ? 0 : 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 380, delay: isFirst ? 0 : 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateX: slideX }] }}>
      <TouchableOpacity style={[rc.card, { borderLeftColor: typeConf.color, borderLeftWidth: 3 }]} onPress={onPress} activeOpacity={0.8}>
        {/* type icon + date */}
        <View style={rc.top}>
          <View style={[rc.typeBadge, { backgroundColor: typeConf.color + '18', borderColor: typeConf.color + '40' }]}>
            <Text style={rc.typeIcon}>{typeConf.icon}</Text>
            <Text style={[rc.typeLabel, { color: typeConf.color }]}>{typeConf.label}</Text>
          </View>
          <View style={rc.rightTop}>
            <Text style={rc.date}>{date}</Text>
            <TouchableOpacity onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={rc.del}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* title */}
        <Text style={rc.title} numberOfLines={2}>{item.title}</Text>

        {/* meta */}
        <View style={rc.meta}>
          {docName && (
            <View style={rc.metaPill}>
              <Text style={rc.metaIcon}>👨‍⚕️</Text>
              <Text style={rc.metaText}>Dr. {docName}</Text>
            </View>
          )}
          {ext && (
            <View style={rc.metaPill}>
              <Text style={rc.metaIcon}>📎</Text>
              <Text style={rc.metaText}>{ext.toUpperCase()}</Text>
            </View>
          )}
          {item.notes && (
            <Text style={rc.notes} numberOfLines={1}>{item.notes}</Text>
          )}
        </View>

        {/* open file button */}
        {item.file_path && (
          <View style={[rc.fileCta, { backgroundColor: typeConf.color + '12', borderColor: typeConf.color + '33' }]}>
            <Text style={[rc.fileCtaText, { color: typeConf.color }]}>📂 Open File →</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}
const rc = StyleSheet.create({
  card:      { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 16, gap: 10, ...shadows.card, borderWidth: 1, borderColor: colors.border },
  top:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1 },
  typeIcon:  { fontSize: 14 },
  typeLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  rightTop:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date:      { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  del:       { fontSize: 13, color: colors.danger },
  title:     { fontSize: 16, fontWeight: '700', color: colors.text, lineHeight: 22 },
  meta:      { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  metaPill:  { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceVariant, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  metaIcon:  { fontSize: 11 },
  metaText:  { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  notes:     { fontSize: 12, color: colors.textMuted, flex: 1 },
  fileCta:   { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderWidth: 1, alignSelf: 'flex-start' },
  fileCtaText:{ fontSize: 12, fontWeight: '700' },
});

// ── Month header ──────────────────────────────────────────────────────────────
function MonthHeader({ monthKey, count }: { monthKey: string; count: number }) {
  const date = new Date(monthKey + '-01');
  const label = date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  return (
    <View style={mh.row}>
      <View style={mh.line} />
      <View style={mh.chip}>
        <Text style={mh.text}>{label}</Text>
        <View style={mh.countBadge}><Text style={mh.count}>{count}</Text></View>
      </View>
      <View style={mh.line} />
    </View>
  );
}
const mh = StyleSheet.create({
  row:        { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  line:       { flex: 1, height: 1, backgroundColor: colors.border },
  chip:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceVariant, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: colors.border },
  text:       { fontSize: 12, fontWeight: '800', color: colors.textSecondary, letterSpacing: 0.2 },
  countBadge: { backgroundColor: colors.primary, borderRadius: 9, width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  count:      { fontSize: 10, fontWeight: '900', color: '#000' },
});

// ── Stats mini bar ────────────────────────────────────────────────────────────
function StatsPills({ reports }: { reports: any[] }) {
  const counts: Record<string, number> = {};
  for (const r of reports) {
    const t = r.report_type || 'Other';
    counts[t] = (counts[t] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg }}>
        {top.map(([type, cnt]) => {
          const conf = getType(type);
          return (
            <View key={type} style={[sp.pill, { borderColor: conf.color + '40', backgroundColor: conf.color + '10' }]}>
              <Text style={sp.icon}>{conf.icon}</Text>
              <Text style={[sp.label, { color: conf.color }]}>{conf.label}</Text>
              <View style={[sp.badge, { backgroundColor: conf.color }]}>
                <Text style={sp.badgeText}>{cnt}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
const sp = StyleSheet.create({
  pill:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1 },
  icon:      { fontSize: 14 },
  label:     { fontSize: 12, fontWeight: '700' },
  badge:     { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 9, fontWeight: '900', color: '#fff' },
});

// ═════════════════════════════════════════════════════════════════════════════
export default function MedicalReportsScreen() {
  const [reports,    setReports]    = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [view,       setView]       = useState<'timeline' | 'list'>('timeline');

  const load = async () => {
    try {
      const res = await medicalReportsAPI.getAll();
      setReports(res.data.data || []);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not load reports');
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleView = async (item: any) => {
    try {
      const res = await medicalReportsAPI.getOne(item.id);
      const url = res.data.data?.signed_url;
      if (!url) { Alert.alert('No file', 'No file attached to this report.'); return; }
      await Linking.openURL(url);
    } catch { Alert.alert('Error', 'Could not open the file.'); }
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Report', `Delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await medicalReportsAPI.delete(id); load(); } },
    ]);
  };

  const grouped = groupByMonth(reports);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* ── Header ─────────────────────────────────────────── */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.pageTitle}>Medical History</Text>
          <Text style={s.pageSub}>{reports.length} {reports.length === 1 ? 'record' : 'records'} · Chronological view</Text>
        </View>
        <TouchableOpacity style={[s.viewToggle, view === 'timeline' && s.viewToggleActive]} onPress={() => setView(v => v === 'timeline' ? 'list' : 'timeline')}>
          <Text style={[s.viewToggleText, view === 'timeline' && s.viewToggleTextActive]}>
            {view === 'timeline' ? '☰' : '⏳'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.addBtn} onPress={() => router.push('/medical-reports/add')} activeOpacity={0.85}>
          <Text style={s.addBtnText}>+ Upload</Text>
        </TouchableOpacity>
      </View>

      {/* ── Type pills ──────────────────────────────────────── */}
      {reports.length > 0 && <StatsPills reports={reports} />}

      {/* ── Timeline / List ─────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {reports.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 64, marginBottom: 8 }}>🗂</Text>
            <Text style={s.emptyTitle}>No medical records yet</Text>
            <Text style={s.emptySub}>Upload lab results, X-rays, scans, discharge summaries and more.</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/medical-reports/add')}>
              <Text style={s.emptyBtnText}>+ Upload first report</Text>
            </TouchableOpacity>
          </View>
        ) : view === 'timeline' ? (
          /* ── TIMELINE VIEW ──────────────────────────────── */
          grouped.map(([monthKey, items], gIdx) => (
            <View key={monthKey}>
              <MonthHeader monthKey={monthKey} count={items.length} />
              {items.map((item, idx) => {
                const conf = getType(item.report_type || 'Other');
                const isFirst = gIdx === 0 && idx === 0;
                return (
                  <View key={item.id} style={s.timelineRow}>
                    {/* Spine */}
                    <View style={s.spineCol}>
                      <TimelineNode color={conf.color} isFirst={isFirst} />
                      {!(gIdx === grouped.length - 1 && idx === items.length - 1) && (
                        <View style={s.spine} />
                      )}
                    </View>
                    {/* Card */}
                    <View style={s.cardWrap}>
                      <ReportCard
                        item={item}
                        onPress={() => handleView(item)}
                        onDelete={() => handleDelete(item.id, item.title)}
                        isFirst={isFirst}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        ) : (
          /* ── LIST VIEW ──────────────────────────────────── */
          reports.map((item, idx) => (
            <ReportCard
              key={item.id}
              item={item}
              onPress={() => handleView(item)}
              onDelete={() => handleDelete(item.id, item.title)}
              isFirst={idx === 0}
            />
          ))
        )}
      </ScrollView>

      {/* FAB */}
      {reports.length > 0 && (
        <TouchableOpacity style={s.fab} onPress={() => router.push('/medical-reports/add')} activeOpacity={0.85}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 14, gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  backBtn:  { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceVariant, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 18, color: colors.primary, lineHeight: 22 },
  pageTitle:{ fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  pageSub:  { fontSize: 11, color: colors.textMuted, marginTop: 1 },

  viewToggle:        { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  viewToggleActive:  { backgroundColor: colors.primaryGlow, borderColor: colors.primary },
  viewToggleText:    { fontSize: 16 },
  viewToggleTextActive: { color: colors.primary },

  addBtn:     { backgroundColor: '#10B981', paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.lg },
  addBtnText: { fontSize: 13, fontWeight: '800', color: '#fff' },

  scroll: { padding: spacing.lg, paddingBottom: 120, gap: 0 },

  // Timeline
  timelineRow: { flexDirection: 'row', gap: 14, marginBottom: 16 },
  spineCol:    { width: 22, alignItems: 'center', paddingTop: 18 },
  spine:       { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 6, borderRadius: 1 },
  cardWrap:    { flex: 1, paddingBottom: 4 },

  // List view gap
  empty:      { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  emptySub:   { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, paddingHorizontal: 24 },
  emptyBtn:   { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.xl, marginTop: 8 },
  emptyBtnText: { fontSize: 15, fontWeight: '800', color: '#fff' },

  fab: {
    position: 'absolute', bottom: 32, right: spacing.lg,
    width: 54, height: 54, borderRadius: 27,
    backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#10B981', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8,
  },
  fabText: { fontSize: 26, color: '#fff', fontWeight: '300', lineHeight: 30 },
});
