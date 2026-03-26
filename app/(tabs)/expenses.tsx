import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl, SectionList,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { expensesAPI } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

// ── Category config ────────────────────────────────────────────
export const EXPENSE_CATEGORIES: Record<string, { label: string; color: string; icon: string }> = {
  food:          { label: 'Food & Dining',    color: '#EF4444', icon: '🍽' },
  transport:     { label: 'Transport',        color: '#3B82F6', icon: '🚌' },
  shopping:      { label: 'Shopping',         color: '#EC4899', icon: '🛍' },
  health:        { label: 'Health',           color: '#10B981', icon: '❤️' },
  bills:         { label: 'Bills & Utils',    color: '#F59E0B', icon: '⚡' },
  entertainment: { label: 'Entertainment',    color: '#8B5CF6', icon: '🎬' },
  education:     { label: 'Education',        color: '#6366F1', icon: '📚' },
  rent:          { label: 'Rent & Housing',   color: '#14B8A6', icon: '🏠' },
  fuel:          { label: 'Fuel',             color: '#F97316', icon: '⛽' },
  groceries:     { label: 'Groceries',        color: '#84CC16', icon: '🛒' },
  salary:        { label: 'Salary / Income',  color: '#00D4AA', icon: '💰' },
  other:         { label: 'Other',            color: '#6B7280', icon: '📦' },
};

// ── Helpers ────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function fmt(amount: number) {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function groupByDate(items: any[]): { title: string; data: any[] }[] {
  const map: Record<string, any[]> = {};
  for (const item of items) {
    if (!map[item.date]) map[item.date] = [];
    map[item.date].push(item);
  }
  return Object.entries(map).map(([title, data]) => ({ title, data }));
}

function formatDateHeader(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

// ── Expense Row ────────────────────────────────────────────────
function ExpenseRow({ item, onPress, onDelete }: { item: any; onPress: () => void; onDelete: () => void }) {
  const cat   = EXPENSE_CATEGORIES[item.category] || EXPENSE_CATEGORIES.other;
  const color = item.is_income ? colors.success : cat.color;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.78}>
      <View style={[styles.rowIcon, { backgroundColor: color + '18', borderColor: color + '44' }]}>
        <Text style={styles.rowIconText}>{cat.icon}</Text>
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowDesc} numberOfLines={1}>
          {item.description || cat.label}
        </Text>
        <View style={styles.rowMeta}>
          <View style={[styles.catPill, { backgroundColor: color + '15' }]}>
            <Text style={[styles.catPillText, { color }]}>{cat.label}</Text>
          </View>
          {item.payment_method && (
            <Text style={styles.payMethod}>{item.payment_method}</Text>
          )}
        </View>
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.rowAmount, { color: item.is_income ? colors.success : colors.text }]}>
          {item.is_income ? '+' : '-'}{fmt(parseFloat(item.amount))}
        </Text>
        <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 12, right: 4 }}>
          <Text style={styles.deleteText}>✕</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ── Main Screen ────────────────────────────────────────────────
export default function ExpensesScreen() {
  const now = new Date();
  const [month, setMonth]       = useState(now.getMonth() + 1);
  const [year, setYear]         = useState(now.getFullYear());
  const [expenses, setExpenses] = useState<any[]>([]);
  const [stats, setStats]       = useState<any>(null);
  const [refreshing, setRefresh]= useState(false);

  const load = async (m = month, y = year) => {
    try {
      const [expRes, stRes] = await Promise.all([
        expensesAPI.getAll({ month: m, year: y }),
        expensesAPI.getStats({ month: m, year: y }),
      ]);
      setExpenses(expRes.data.data || []);
      setStats(stRes.data);
    } catch {}
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefresh(true); await load(); setRefresh(false); };

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1;  y++; }
    if (m < 1)  { m = 12; y--; }
    setMonth(m); setYear(y);
    load(m, y);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await expensesAPI.delete(id); load(); } },
    ]);
  };

  const sections = groupByDate(expenses);

  const spent  = stats?.totalSpent  || 0;
  const income = stats?.totalIncome || 0;
  const net    = income - spent;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Expenses</Text>
          <Text style={styles.pageSub}>{expenses.length} entries</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={[styles.reportBtn, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}
            onPress={() => router.push('/expenses/history' as any)}
            activeOpacity={0.8}
          >
            <Text style={[styles.reportBtnText, { color: colors.textSecondary }]}>⏳ History</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.reportBtn}
            onPress={() => router.push({ pathname: '/expenses/monthly' as any, params: { month, year } })}
            activeOpacity={0.8}
          >
            <Text style={styles.reportBtnText}>📊 Report</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Month picker */}
      <View style={styles.monthPicker}>
        <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={styles.arrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{MONTHS[month - 1]} {year}</Text>
        <TouchableOpacity onPress={() => changeMonth(1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Summary bar */}
      <View style={styles.summaryBar}>
        {[
          { label: 'Spent',  value: fmt(spent),  color: colors.danger   },
          { label: 'Income', value: fmt(income), color: colors.success  },
          { label: 'Net',    value: (net >= 0 ? '+' : '') + fmt(Math.abs(net)), color: net >= 0 ? colors.success : colors.danger },
        ].map((s, i) => (
          <View key={s.label} style={[styles.statItem, i > 0 && styles.statBorder]}>
            <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Day-grouped list */}
      {sections.length > 0 ? (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderSectionHeader={({ section: { title, data } }) => {
            const daySpent = data.filter((e: any) => !e.is_income).reduce((s: number, e: any) => s + parseFloat(e.amount), 0);
            return (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionDate}>{formatDateHeader(title)}</Text>
                <Text style={styles.sectionTotal}>-{fmt(daySpent)}</Text>
              </View>
            );
          }}
          renderItem={({ item }) => (
            <ExpenseRow
              item={item}
              onPress={() => router.push({ pathname: '/expenses/add' as any, params: { id: item.id } })}
              onDelete={() => handleDelete(item.id)}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled
        />
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIconBox}>
            <Text style={styles.emptyIcon}>₹</Text>
          </View>
          <Text style={styles.emptyTitle}>No entries for {MONTHS[month - 1]}</Text>
          <Text style={styles.emptySub}>Track every rupee you spend and earn. Get a clear picture of where your money goes.</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/expenses/add' as any)} activeOpacity={0.8}>
            <Text style={styles.emptyBtnText}>Add first entry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/expenses/add' as any)} activeOpacity={0.85}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  pageTitle: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  pageSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  reportBtn: { backgroundColor: colors.primaryGlow, borderWidth: 1, borderColor: colors.borderGold, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md },
  reportBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },

  monthPicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 24 },
  arrow: { fontSize: 28, color: colors.textSecondary, lineHeight: 32 },
  monthLabel: { fontSize: 18, fontWeight: '700', color: colors.text, minWidth: 120, textAlign: 'center' },

  summaryBar: {
    flexDirection: 'row', backgroundColor: colors.surface,
    marginHorizontal: spacing.lg, marginBottom: 8, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
  },
  statItem:   { flex: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.border },
  statVal:    { fontSize: 15, fontWeight: '800' },
  statLabel:  { fontSize: 10, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 8, backgroundColor: colors.background },
  sectionDate:   { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  sectionTotal:  { fontSize: 12, fontWeight: '700', color: colors.danger },

  list: { paddingBottom: 100 },

  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: 12, gap: 12 },
  rowIcon:     { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowIconText: { fontSize: 18 },
  rowBody:     { flex: 1, gap: 4 },
  rowDesc:     { fontSize: 14, fontWeight: '500', color: colors.text },
  rowMeta:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  catPill:     { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  catPillText: { fontSize: 10, fontWeight: '700' },
  payMethod:   { fontSize: 11, color: colors.textMuted },
  rowRight:    { alignItems: 'flex-end', gap: 4 },
  rowAmount:   { fontSize: 15, fontWeight: '700' },
  deleteText:  { fontSize: 12, color: colors.danger },

  empty: { flex: 1, alignItems: 'center', paddingTop: 60, paddingHorizontal: spacing.lg, gap: 14 },
  emptyIconBox: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryGlow, borderWidth: 1, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center' },
  emptyIcon:    { fontSize: 28, color: colors.primary, fontWeight: '700' },
  emptyTitle:   { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub:     { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn:     { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 13, borderRadius: radius.lg },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: colors.black },

  fab: {
    position: 'absolute', bottom: 92, right: spacing.lg,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.45, shadowRadius: 10, elevation: 8,
  },
  fabText: { fontSize: 28, color: colors.black, fontWeight: '300', lineHeight: 32 },
});
