import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, RefreshControl, Animated, Dimensions,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { expensesAPI } from '../../services/api';
import { colors, radius, spacing, shadows } from '../../constants/theme';
import { EXPENSE_CATEGORIES } from '../(tabs)/expenses';

const { width: W } = Dimensions.get('window');

// ── helpers ───────────────────────────────────────────────────────────────────
const fmt = (n: number) => '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

const fmtDay = (s: string) =>
  new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

const fmtMonthYear = (s: string) => {
  const [y, m] = s.split('-');
  return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

type Expense = {
  id: string; title: string; amount: number; type: 'expense' | 'income';
  category: string; date: string; notes?: string; created_at: string;
};

// Group by date (day) then by month
function groupByDay(expenses: Expense[]) {
  const days: Record<string, Expense[]> = {};
  for (const e of expenses) {
    const key = e.date || e.created_at.split('T')[0];
    if (!days[key]) days[key] = [];
    days[key].push(e);
  }
  return Object.entries(days).sort((a, b) => b[0].localeCompare(a[0]));
}

function groupByMonth(expenses: Expense[]) {
  const months: Record<string, { expenses: Expense[]; spent: number; income: number }> = {};
  for (const e of expenses) {
    const key = (e.date || e.created_at.split('T')[0]).slice(0, 7); // YYYY-MM
    if (!months[key]) months[key] = { expenses: [], spent: 0, income: 0 };
    months[key].expenses.push(e);
    if (e.type === 'expense') months[key].spent  += e.amount;
    else                      months[key].income += e.amount;
  }
  return Object.entries(months).sort((a, b) => b[0].localeCompare(a[0]));
}

// ── Day node ──────────────────────────────────────────────────────────────────
function DayNode({ isFirst, color }: { isFirst: boolean; color: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!isFirst) return;
    Animated.loop(Animated.sequence([
      Animated.timing(scale, { toValue: 1.5, duration: 800, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,   duration: 800, useNativeDriver: true }),
    ])).start();
  }, []);
  return (
    <View style={dn.wrap}>
      {isFirst && <Animated.View style={[dn.ring, { borderColor: color + '55', transform: [{ scale }] }]} />}
      <View style={[dn.dot, { backgroundColor: color }]} />
    </View>
  );
}
const dn = StyleSheet.create({
  wrap: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  dot:  { width: 10, height: 10, borderRadius: 5 },
});

// ── Transaction row ───────────────────────────────────────────────────────────
function TxRow({ item }: { item: Expense }) {
  const cat    = (EXPENSE_CATEGORIES as any)[item.category] || EXPENSE_CATEGORIES.other;
  const isInc  = item.type === 'income';
  const amount = isInc ? item.amount : -item.amount;
  const op     = useRef(new Animated.Value(0)).current;
  const tx     = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.timing(tx, { toValue: 0, duration: 340, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity: op, transform: [{ translateX: tx }] }}>
      <View style={tr.row}>
        <View style={[tr.iconBox, { backgroundColor: cat.color + '18', borderColor: cat.color + '33' }]}>
          <Text style={tr.icon}>{cat.icon}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={tr.title} numberOfLines={1}>{item.title}</Text>
          <View style={tr.meta}>
            <View style={[tr.catPill, { backgroundColor: cat.color + '15' }]}>
              <Text style={[tr.catText, { color: cat.color }]}>{cat.label}</Text>
            </View>
            {item.notes ? <Text style={tr.notes} numberOfLines={1}>{item.notes}</Text> : null}
          </View>
        </View>
        <Text style={[tr.amount, { color: isInc ? colors.success : colors.danger }]}>
          {isInc ? '+' : '-'}{fmt(item.amount)}
        </Text>
      </View>
    </Animated.View>
  );
}
const tr = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  iconBox: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  icon:    { fontSize: 18 },
  title:   { fontSize: 14, fontWeight: '700', color: colors.text },
  meta:    { flexDirection: 'row', gap: 8, alignItems: 'center' },
  catPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  catText: { fontSize: 10, fontWeight: '700' },
  notes:   { fontSize: 11, color: colors.textMuted, flex: 1 },
  amount:  { fontSize: 15, fontWeight: '800', minWidth: 70, textAlign: 'right' },
});

// ── Day card ──────────────────────────────────────────────────────────────────
function DayCard({ dayKey, items, isFirst }: { dayKey: string; items: Expense[]; isFirst: boolean }) {
  const daySpent  = items.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const dayIncome = items.filter(e => e.type === 'income' ).reduce((s, e) => s + e.amount, 0);
  const dominantColor = dayIncome > daySpent ? colors.success : colors.danger;

  return (
    <View style={dc.row}>
      {/* Spine */}
      <View style={dc.spineCol}>
        <DayNode isFirst={isFirst} color={dominantColor} />
        {!isFirst && <View style={dc.spine} />}
      </View>
      {/* Content */}
      <View style={{ flex: 1, paddingBottom: 16 }}>
        {/* Day header */}
        <View style={dc.dayHeader}>
          <Text style={dc.dayLabel}>{fmtDay(dayKey)}</Text>
          <View style={dc.daySummary}>
            {daySpent  > 0 && <Text style={[dc.dayAmt, { color: colors.danger  }]}>-{fmt(daySpent)}</Text>}
            {dayIncome > 0 && <Text style={[dc.dayAmt, { color: colors.success }]}>+{fmt(dayIncome)}</Text>}
          </View>
        </View>
        {/* Transactions */}
        <View style={dc.card}>
          {items.map((item, idx) => (
            <View key={item.id}>
              {idx > 0 && <View style={dc.divider} />}
              <TxRow item={item} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
const dc = StyleSheet.create({
  row:       { flexDirection: 'row', gap: 14 },
  spineCol:  { width: 20, alignItems: 'center', paddingTop: 14 },
  spine:     { width: 2, flex: 1, backgroundColor: colors.border, marginTop: 6, borderRadius: 1 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingTop: 4 },
  dayLabel:  { fontSize: 12, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  daySummary:{ flexDirection: 'row', gap: 10 },
  dayAmt:    { fontSize: 13, fontWeight: '800' },
  card:      { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, ...shadows.card },
  divider:   { height: 1, backgroundColor: colors.border },
});

// ── Month summary band ────────────────────────────────────────────────────────
function MonthBand({ monthKey, spent, income }: { monthKey: string; spent: number; income: number }) {
  const net = income - spent;
  return (
    <View style={mb.wrap}>
      <Text style={mb.title}>{fmtMonthYear(monthKey)}</Text>
      <View style={mb.pills}>
        <View style={[mb.pill, { backgroundColor: colors.danger + '15', borderColor: colors.danger + '33' }]}>
          <Text style={[mb.pillText, { color: colors.danger }]}>↓ {fmt(spent)}</Text>
        </View>
        {income > 0 && (
          <View style={[mb.pill, { backgroundColor: colors.success + '15', borderColor: colors.success + '33' }]}>
            <Text style={[mb.pillText, { color: colors.success }]}>↑ {fmt(income)}</Text>
          </View>
        )}
        <View style={[mb.pill, { backgroundColor: (net >= 0 ? colors.success : colors.danger) + '15', borderColor: (net >= 0 ? colors.success : colors.danger) + '33' }]}>
          <Text style={[mb.pillText, { color: net >= 0 ? colors.success : colors.danger }]}>{net >= 0 ? '=' : '!'} {net >= 0 ? '+' : ''}{fmt(net)}</Text>
        </View>
      </View>
    </View>
  );
}
const mb = StyleSheet.create({
  wrap:     { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  title:    { fontSize: 13, fontWeight: '800', color: colors.text, flex: 1 },
  pills:    { flexDirection: 'row', gap: 6 },
  pill:     { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1 },
  pillText: { fontSize: 11, fontWeight: '800' },
});

// ── Spending sparkline ────────────────────────────────────────────────────────
function Sparkline({ months }: { months: ReturnType<typeof groupByMonth> }) {
  const allSpent = months.map(([, v]) => v.spent);
  const max      = Math.max(...allSpent, 1);
  const last5    = months.slice(0, 5).reverse();
  return (
    <View style={sl.wrap}>
      <Text style={sl.title}>📊 Spending Trend</Text>
      <View style={sl.chartRow}>
        {last5.map(([key, val]) => {
          const h = Math.max((val.spent / max) * 60, 4);
          const [, m] = key.split('-');
          const label = new Date(2000, parseInt(m) - 1).toLocaleDateString('en-IN', { month: 'short' });
          return (
            <View key={key} style={sl.barWrap}>
              <Text style={[sl.amt, { color: colors.danger }]}>
                {val.spent >= 1000 ? '₹' + (val.spent / 1000).toFixed(0) + 'k' : '₹' + val.spent.toFixed(0)}
              </Text>
              <View style={[sl.bar, { height: h, backgroundColor: colors.danger + '88' }]} />
              <Text style={sl.label}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
const sl = StyleSheet.create({
  wrap:    { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12, ...shadows.card },
  title:   { fontSize: 12, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  chartRow:{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 90, paddingTop: 16 },
  barWrap: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  bar:     { width: '80%', borderRadius: 4, maxWidth: 32 },
  label:   { fontSize: 10, color: colors.textMuted, fontWeight: '700' },
  amt:     { fontSize: 9, fontWeight: '800', textAlign: 'center' },
});

// ═════════════════════════════════════════════════════════════════════════════
export default function ExpensesHistoryScreen() {
  const [expenses,   setExpenses]   = useState<Expense[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState<'all' | 'expense' | 'income'>('all');

  const load = async () => {
    try {
      const res = await expensesAPI.getAll({ limit: 200 });
      setExpenses(res.data.data || []);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not load expenses');
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const filtered = filter === 'all' ? expenses : expenses.filter(e => e.type === filter);
  const byDay    = groupByDay(filtered);
  const byMonth  = groupByMonth(filtered);

  const totalSpent  = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const totalIncome = expenses.filter(e => e.type === 'income' ).reduce((s, e) => s + e.amount, 0);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* ── Header ─────────────────────────────────────────── */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.pageTitle}>Expense History</Text>
          <Text style={s.pageSub}>{expenses.length} transactions · All time</Text>
        </View>
        <TouchableOpacity style={s.addBtn} onPress={() => router.push('/expenses/add')} activeOpacity={0.85}>
          <Text style={s.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* ── Filter pills ────────────────────────────────────── */}
      <View style={s.filterRow}>
        {(['all', 'expense', 'income'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[s.filterPill, filter === f && s.filterPillActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[s.filterText, filter === f && s.filterTextActive]}>
              {f === 'all' ? '🔀 All' : f === 'expense' ? '↓ Expenses' : '↑ Income'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {expenses.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 56 }}>💸</Text>
            <Text style={s.emptyTitle}>No transactions yet</Text>
            <Text style={s.emptySub}>Track your spending and income to see a complete financial timeline here.</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/expenses/add')}>
              <Text style={s.emptyBtnText}>+ Add first transaction</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Sparkline */}
            {byMonth.length >= 2 && <Sparkline months={byMonth} />}

            {/* Timeline by day grouped by month */}
            {byMonth.map(([monthKey, monthData]) => {
              const monthDays = groupByDay(monthData.expenses);
              return (
                <View key={monthKey} style={{ marginTop: 20 }}>
                  <MonthBand monthKey={monthKey} spent={monthData.spent} income={monthData.income} />
                  {monthDays.map(([dayKey, dayItems], dIdx) => {
                    const globalIdx = byDay.findIndex(([k]) => k === dayKey);
                    return (
                      <DayCard
                        key={dayKey}
                        dayKey={dayKey}
                        items={dayItems}
                        isFirst={globalIdx === 0}
                      />
                    );
                  })}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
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
  addBtn:   { backgroundColor: '#00D4AA', paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.lg },
  addBtnText:{ fontSize: 13, fontWeight: '800', color: '#000' },

  filterRow:      { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  filterPill:     { flex: 1, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  filterPillActive:{ backgroundColor: colors.primaryGlow, borderColor: colors.primary },
  filterText:     { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  filterTextActive:{ color: colors.primary },

  scroll: { padding: spacing.lg, paddingBottom: 100, gap: 0 },

  empty:      { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  emptySub:   { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, paddingHorizontal: 24 },
  emptyBtn:   { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.xl, marginTop: 8 },
  emptyBtnText:{ fontSize: 15, fontWeight: '800', color: '#000' },
});
