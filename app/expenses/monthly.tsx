import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { expensesAPI } from '../../services/api';
import { colors, spacing, radius } from '../../constants/theme';
import { EXPENSE_CATEGORIES } from '../(tabs)/expenses';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function fmt(n: number) {
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// Pure-RN horizontal bar chart — no external library
function CategoryBar({ label, amount, total, color, icon }: { label: string; amount: number; total: number; color: string; icon: string }) {
  const pct = total > 0 ? Math.max((amount / total) * 100, 2) : 0;
  return (
    <View style={barStyles.row}>
      <Text style={barStyles.icon}>{icon}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={barStyles.labelRow}>
          <Text style={barStyles.label}>{label}</Text>
          <Text style={[barStyles.amount, { color }]}>{fmt(amount)}</Text>
        </View>
        <View style={barStyles.track}>
          <View style={[barStyles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
        </View>
        <Text style={barStyles.pct}>{pct.toFixed(1)}% of total</Text>
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8 },
  icon:     { fontSize: 20, width: 26 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  label:    { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1 },
  amount:   { fontSize: 13, fontWeight: '700' },
  track:    { height: 8, backgroundColor: colors.surfaceVariant, borderRadius: radius.full, overflow: 'hidden' },
  fill:     { height: 8, borderRadius: radius.full },
  pct:      { fontSize: 10, color: colors.textMuted },
});

export default function MonthlyReportScreen() {
  const params = useLocalSearchParams<{ month?: string; year?: string }>();
  const now = new Date();
  const [month, setMonth] = useState(parseInt(params.month || '') || now.getMonth() + 1);
  const [year,  setYear]  = useState(parseInt(params.year  || '') || now.getFullYear());
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async (m: number, y: number) => {
    setLoading(true);
    try {
      const res = await expensesAPI.getStats({ month: m, year: y });
      setStats(res.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(month, year); }, []);

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1;  y++; }
    if (m < 1)  { m = 12; y--; }
    setMonth(m); setYear(y); load(m, y);
  };

  const spent  = stats?.totalSpent  || 0;
  const income = stats?.totalIncome || 0;
  const net    = income - spent;

  const catEntries = Object.entries((stats?.byCategory || {}) as Record<string, number>)
    .sort((a, b) => b[1] - a[1]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Monthly Report</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Month Navigator */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.navArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthTitle}>{MONTHS[month - 1]} {year}</Text>
          <TouchableOpacity onPress={() => changeMonth(1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.navArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadBox}><Text style={styles.loadText}>Loading…</Text></View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.cards}>
              <View style={[styles.card, { borderColor: colors.danger + '44', backgroundColor: colors.danger + '08' }]}>
                <Text style={styles.cardIcon}>↓</Text>
                <Text style={[styles.cardVal, { color: colors.danger }]}>{fmt(spent)}</Text>
                <Text style={styles.cardLabel}>Total Spent</Text>
              </View>
              <View style={[styles.card, { borderColor: colors.success + '44', backgroundColor: colors.success + '08' }]}>
                <Text style={styles.cardIcon}>↑</Text>
                <Text style={[styles.cardVal, { color: colors.success }]}>{fmt(income)}</Text>
                <Text style={styles.cardLabel}>Total Income</Text>
              </View>
              <View style={[styles.card, styles.cardFull, {
                borderColor: (net >= 0 ? colors.success : colors.danger) + '44',
                backgroundColor: (net >= 0 ? colors.success : colors.danger) + '08',
              }]}>
                <Text style={styles.cardIcon}>{net >= 0 ? '✓' : '!'}</Text>
                <Text style={[styles.cardVal, { color: net >= 0 ? colors.success : colors.danger }]}>
                  {net >= 0 ? '+' : ''}{fmt(net)}
                </Text>
                <Text style={styles.cardLabel}>Net Balance  ·  {stats?.transactionCount || 0} transactions</Text>
              </View>
            </View>

            {/* Category Breakdown */}
            {catEntries.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Spending by Category</Text>
                <View style={styles.sectionBody}>
                  {catEntries.map(([key, amount]) => {
                    const cat = EXPENSE_CATEGORIES[key] || EXPENSE_CATEGORIES.other;
                    return (
                      <CategoryBar
                        key={key}
                        label={cat.label}
                        icon={cat.icon}
                        amount={amount as number}
                        total={spent}
                        color={cat.color}
                      />
                    );
                  })}
                </View>
              </View>
            )}

            {/* Top Spending Days */}
            {stats?.topDays?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Top Spending Days</Text>
                <View style={styles.sectionBody}>
                  {stats.topDays.map((d: any, i: number) => {
                    const date = new Date(d.date + 'T00:00:00');
                    return (
                      <View key={d.date} style={[styles.topDayRow, i < stats.topDays.length - 1 && styles.rowDivider]}>
                        <View style={[styles.rankBadge, { backgroundColor: i === 0 ? colors.primaryGlow : colors.surfaceVariant }]}>
                          <Text style={[styles.rankText, { color: i === 0 ? colors.primary : colors.textMuted }]}>#{i + 1}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.dayDate}>
                            {date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                          </Text>
                        </View>
                        <Text style={[styles.dayAmount, { color: colors.danger }]}>{fmt(d.spent)}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Day-by-day sparkline (text-based) */}
            {stats?.byDay && Object.keys(stats.byDay).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Daily Activity</Text>
                <View style={[styles.sectionBody, { paddingVertical: 12 }]}>
                  <View style={styles.sparkRow}>
                    {Object.entries(stats.byDay as Record<string, { spent: number; income: number }>)
                      .sort((a, b) => a[0].localeCompare(b[0]))
                      .map(([date, vals]) => {
                        const maxSpent = Math.max(...Object.values(stats.byDay as Record<string, any>).map((v: any) => v.spent), 1);
                        const barH = Math.max(Math.round((vals.spent / maxSpent) * 48), 4);
                        const d = new Date(date + 'T00:00:00');
                        return (
                          <View key={date} style={styles.sparkBarWrap}>
                            <View style={[styles.sparkBar, { height: barH, backgroundColor: colors.danger + '88' }]} />
                            <Text style={styles.sparkDay}>{d.getDate()}</Text>
                          </View>
                        );
                      })}
                  </View>
                </View>
              </View>
            )}

            {catEntries.length === 0 && !loading && (
              <View style={styles.emptySection}>
                <Text style={styles.emptyText}>No expense data for {MONTHS[month - 1]} {year}</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backText:     { color: colors.primary, fontSize: 15 },
  topBarTitle:  { fontSize: 17, fontWeight: '600', color: colors.text },

  content: { padding: spacing.lg, paddingBottom: 60, gap: 20 },

  monthNav:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  navArrow:   { fontSize: 30, color: colors.textSecondary, lineHeight: 34 },
  monthTitle: { fontSize: 22, fontWeight: '700', color: colors.text, minWidth: 200, textAlign: 'center' },

  loadBox:  { paddingTop: 60, alignItems: 'center' },
  loadText: { fontSize: 14, color: colors.textMuted },

  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    flex: 1, minWidth: '45%', borderRadius: radius.lg, borderWidth: 1,
    padding: spacing.md, gap: 4, alignItems: 'center',
  },
  cardFull:  { width: '100%', flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  cardIcon:  { fontSize: 18, color: colors.textMuted },
  cardVal:   { fontSize: 22, fontWeight: '800' },
  cardLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5  },

  section:     { gap: 10 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  sectionBody:  { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },

  topDayRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rankBadge:  { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rankText:   { fontSize: 11, fontWeight: '800' },
  dayDate:    { fontSize: 14, fontWeight: '500', color: colors.text },
  dayAmount:  { fontSize: 15, fontWeight: '700' },

  sparkRow:     { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 60 },
  sparkBarWrap: { flex: 1, alignItems: 'center', gap: 3, justifyContent: 'flex-end' },
  sparkBar:     { width: '100%', borderRadius: 3, maxWidth: 24 },
  sparkDay:     { fontSize: 8, color: colors.textMuted, fontWeight: '600' },

  emptySection: { alignItems: 'center', paddingVertical: 40 },
  emptyText:    { fontSize: 14, color: colors.textMuted },
});
