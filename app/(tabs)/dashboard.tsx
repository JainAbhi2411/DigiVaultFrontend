import { useCallback, useRef, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, Easing, Dimensions, Image, RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore, useVaultStore } from '../../store';
import { documentsAPI, switchAPI, emergencyAPI, expensesAPI, nomineesAPI } from '../../services/api';
import { colors, radius, spacing, shadows, categoryColors } from '../../constants/theme';
import AppDrawer from '../../components/AppDrawer';

const { width: W } = Dimensions.get('window');
const ease = Easing.bezier(0.25, 0.46, 0.45, 0.94);
const IMG_VAULT   = require('../../assets/vault_hero.png');
const IMG_EXPENSE = require('../../assets/expense_feature.png');
const IMG_HEALTH  = require('../../assets/health_feature.png');
const AUTO_REFRESH_MS = 60_000; // refresh every 60 s while focused

// ── helpers ───────────────────────────────────────────────────────────────────
const getGreeting = () => {
  const h = new Date().getHours();
  return h < 5 ? '🌙 Good night' : h < 12 ? '☀️ Good morning' : h < 17 ? '🌤 Good afternoon' : '🌆 Good evening';
};
const fmtTime = (d: string) => {
  const dt = new Date(d);
  const now = new Date();
  const diffMs = now.getTime() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  const hrs  = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs  < 24) return `${hrs}h ago`;
  if (days < 7)  return `${days}d ago`;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};
const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄', 'image/jpeg': '🖼', 'image/png': '🖼',
  'application/msword': '📝', 'text/plain': '📃',
};
const getDocIcon = (t?: string) => (t && FILE_ICONS[t]) || '📎';

// ── animated in ───────────────────────────────────────────────────────────────
function Rise({ delay = 0, children }: { delay?: number; children: React.ReactNode }) {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(22)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, delay, duration: 520, easing: ease, useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, delay, duration: 560, easing: ease, useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={{ opacity: op, transform: [{ translateY: ty }] }}>{children}</Animated.View>;
}

// ── animated counter ──────────────────────────────────────────────────────────
function CountUp({ to, color }: { to: number; color: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef(0);
  useEffect(() => {
    const step = Math.max(1, Math.ceil(to / 30));
    const id = setInterval(() => {
      ref.current = Math.min(ref.current + step, to);
      setVal(ref.current);
      if (ref.current >= to) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [to]);
  return <Text style={[cU.num, { color }]}>{val}</Text>;
}
const cU = StyleSheet.create({ num: { fontSize: 22, fontWeight: '900', lineHeight: 26 } });

// ── pulse dot ─────────────────────────────────────────────────────────────────
function PulseDot({ color }: { color: string }) {
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(s, { toValue: 1.8, duration: 800, easing: ease, useNativeDriver: true }),
      Animated.timing(s, { toValue: 1,   duration: 800, easing: ease, useNativeDriver: true }),
    ])).start();
  }, []);
  return (
    <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color + '35', transform: [{ scale: s }], position: 'absolute' }} />
      <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color }} />
    </View>
  );
}

// ── vault health ring ─────────────────────────────────────────────────────────
function HealthRing({ score }: { score: number }) {
  const color = score >= 80 ? colors.success : score >= 50 ? colors.warning : colors.danger;
  const label = score >= 80 ? 'Excellent' : score >= 50 ? 'Fair' : 'At Risk';
  return (
    <View style={[hr.wrap, { borderColor: color + '30', backgroundColor: color + '08' }]}>
      <View style={[hr.ring, { borderColor: color + '55' }]}>
        <Text style={[hr.num, { color }]}>{score}</Text>
        <Text style={hr.denom}>/100</Text>
      </View>
      <View>
        <Text style={[hr.status, { color }]}>{label}</Text>
        <Text style={hr.sub}>Vault Health</Text>
      </View>
    </View>
  );
}
const hr = StyleSheet.create({
  wrap:   { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: radius.lg, padding: 14 },
  ring:   { width: 72, height: 72, borderRadius: 36, borderWidth: 5, alignItems: 'center', justifyContent: 'center', gap: 0 },
  num:    { fontSize: 24, fontWeight: '900', lineHeight: 28 },
  denom:  { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  status: { fontSize: 15, fontWeight: '800' },
  sub:    { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});

// ── skeleton ──────────────────────────────────────────────────────────────────
function Skeleton({ w, h, r = 8 }: { w: number | string; h: number; r?: number }) {
  const op = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(op, { toValue: 1,   duration: 700, useNativeDriver: true }),
      Animated.timing(op, { toValue: 0.4, duration: 700, useNativeDriver: true }),
    ])).start();
  }, []);
  return <Animated.View style={{ width: w as any, height: h, borderRadius: r, backgroundColor: colors.surfaceVariant, opacity: op }} />;
}

// ── feature showcase card ─────────────────────────────────────────────────────
const FEATURES = [
  { key: 'vault',    title: 'Encrypted Vault',   sub: 'Military-grade encrypted documents.',          image: IMG_VAULT,   accent: '#3D7EFF', dest: '/(tabs)/vault',    badge: 'Vault'   },
  { key: 'expenses', title: 'Expense Tracker',   sub: 'Monthly reports & visual breakdowns.',         image: IMG_EXPENSE, accent: '#00D4AA', dest: '/(tabs)/expenses', badge: 'Finance' },
  { key: 'health',   title: 'Health Hub',        sub: 'Doctors, reports, prescriptions & reminders.', image: IMG_HEALTH,  accent: '#10B981', dest: '/doctors',         badge: 'Health'  },
];
const CARD_W = W * 0.78;
function FeatureCard({ item }: { item: typeof FEATURES[0] }) {
  const sc = useRef(new Animated.Value(1)).current;
  const press = () => {
    Animated.sequence([
      Animated.timing(sc, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(sc, { toValue: 1,    duration: 120, useNativeDriver: true }),
    ]).start(() => router.push(item.dest as any));
  };
  return (
    <Animated.View style={[fc.card, { transform: [{ scale: sc }], borderColor: item.accent + '33' }]}>
      <TouchableOpacity onPress={press} activeOpacity={1}>
        <Image source={item.image} style={fc.image} resizeMode="cover" />
        <View style={fc.body}>
          <View style={[fc.badge, { backgroundColor: item.accent + '20', borderColor: item.accent + '55' }]}>
            <Text style={[fc.badgeText, { color: item.accent }]}>{item.badge}</Text>
          </View>
          <Text style={fc.title}>{item.title}</Text>
          <Text style={fc.sub}>{item.sub}</Text>
          <View style={[fc.cta, { borderColor: item.accent + '55', backgroundColor: item.accent + '12' }]}>
            <Text style={[fc.ctaText, { color: item.accent }]}>Explore →</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
const fc = StyleSheet.create({
  card:      { width: CARD_W, borderRadius: radius.xl, borderWidth: 1, backgroundColor: colors.surface, overflow: 'hidden', ...shadows.card },
  image:     { width: '100%', height: 160 },
  body:      { padding: spacing.md, gap: 8 },
  badge:     { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1 },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
  title:     { fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  sub:       { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  cta:       { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1, marginTop: 4 },
  ctaText:   { fontSize: 13, fontWeight: '700' },
});

// ── mini feature tile ─────────────────────────────────────────────────────────
const MINI_FEATURES = [
  { icon: '◈', label: 'Nominees',   sub: 'Trusted contacts', color: '#F59E0B', dest: '/(tabs)/nominees' },
  { icon: '✦', label: 'Diary',      sub: 'Private thoughts', color: '#9B59B6', dest: '/(tabs)/diary'    },
  { icon: '⏻', label: "DM Switch",  sub: 'Inactivity alert', color: '#FF4757', dest: '/switch/settings' },
  { icon: '!', label: 'Emergency',  sub: 'Nominee access',   color: '#F97316', dest: '/emergency'       },
];
function MiniTile({ item }: { item: typeof MINI_FEATURES[0] }) {
  return (
    <TouchableOpacity style={[mt.card, { borderColor: item.color + '30' }]} onPress={() => router.push(item.dest as any)} activeOpacity={0.75}>
      <View style={[mt.iconBox, { backgroundColor: item.color + '15', borderColor: item.color + '40' }]}>
        <Text style={[mt.icon, { color: item.color }]}>{item.icon}</Text>
      </View>
      <Text style={mt.label}>{item.label}</Text>
      <Text style={mt.sub} numberOfLines={1}>{item.sub}</Text>
    </TouchableOpacity>
  );
}
const mt = StyleSheet.create({
  card:   { flex: 1, minWidth: '22%', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, padding: 12, gap: 6 },
  iconBox:{ width: 38, height: 38, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  icon:   { fontSize: 18, fontWeight: '700' },
  label:  { fontSize: 12, fontWeight: '700', color: colors.text },
  sub:    { fontSize: 10, color: colors.textMuted },
});

// ═════════════════════════════════════════════════════════════════════════════
export default function DashboardScreen() {
  const { user } = useAuthStore();
  const { stats, setStats, setDocuments, emergencyRequests, setEmergencyRequests, switchSettings, setSwitchSettings } = useVaultStore();

  const [drawerOpen,    setDrawerOpen]    = useState(false);
  const [refreshing,    setRefreshing]    = useState(false);
  const [initialLoad,   setInitialLoad]   = useState(true);
  const [spentThisMonth, setSpent]        = useState(0);
  const [docCount,      setDocCount]      = useState(0);
  const [nomineeCount,  setNomineeCount]  = useState(0);
  const [lastUpdated,   setLastUpdated]   = useState<Date | null>(null);
  const [greeting,      setGreeting]      = useState(getGreeting());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = async () => {
    try {
      const now = new Date();
      const [s, sw, em, ex] = await Promise.allSettled([
        documentsAPI.getStats(),
        switchAPI.getSettings(),
        emergencyAPI.getAll(),
        expensesAPI.getStats({ month: now.getMonth() + 1, year: now.getFullYear() }),
      ]);
      if (s.status   === 'fulfilled') {
        const statsData = s.value.data.data;
        setStats(statsData);
        // Backend returns totalDocuments and totalNominees in getDashboardStats
        setDocCount(statsData?.totalDocuments ?? 0);
        setNomineeCount(statsData?.totalNominees ?? 0);
      }
      if (sw.status  === 'fulfilled') setSwitchSettings(sw.value.data.data);
      if (em.status  === 'fulfilled') setEmergencyRequests(em.value.data.data);
      if (ex.status  === 'fulfilled') setSpent(ex.value.data?.totalSpent || 0);
      setLastUpdated(new Date());
    } catch {}
    finally { setInitialLoad(false); }
  };

  // Load on focus + start auto-refresh
  useFocusEffect(useCallback(() => {
    load();
    intervalRef.current = setInterval(() => {
      setGreeting(getGreeting());
      load();
    }, AUTO_REFRESH_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []));

  const onRefresh = () => { setRefreshing(true); load().finally(() => setRefreshing(false)); };

  const pendingEM    = (emergencyRequests || []).filter((r: any) => r.status === 'pending');
  const initials     = user?.name?.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase() || '?';
  const intervalDays = switchSettings?.checkin_interval_days ?? 30;
  const lastCheckin  = switchSettings?.last_checkin_at;
  const daysSince    = lastCheckin ? Math.floor((Date.now() - new Date(lastCheckin).getTime()) / 86400000) : 0;
  const switchPct    = Math.min((daysSince / intervalDays) * 100, 100);
  const switchColor  = switchPct > 80 ? colors.danger : switchPct > 50 ? colors.warning : colors.success;
  const score = Math.min(100, Math.round(
    (docCount >= 5 ? 30 : docCount * 6) +
    (user?.emailVerified ? 20 : 0) +
    (user?.phoneVerified ? 15 : 0) +
    (switchPct <= 40 ? 20 : switchPct <= 70 ? 10 : 0) +
    (nomineeCount > 0 ? 15 : 0)
  ));
  const firstNameLabel = user?.name?.split(' ')[0] || 'Keeper';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <AppDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >

        {/* ── TOP BAR ────────────────────────────────────────────── */}
        <Rise delay={0}>
          <View style={s.topBar}>
            <TouchableOpacity style={s.hamburger} onPress={() => setDrawerOpen(true)} activeOpacity={0.7}>
              <View style={s.hLine} />
              <View style={[s.hLine, { width: 14 }]} />
              <View style={[s.hLine, { width: 18 }]} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.greeting}>{greeting}</Text>
              <Text style={s.userName} numberOfLines={1}>{firstNameLabel}</Text>
            </View>
            <TouchableOpacity style={s.avatar} onPress={() => router.push('/profile')} activeOpacity={0.85}>
              <Text style={s.avatarText}>{initials}</Text>
            </TouchableOpacity>
          </View>
        </Rise>

        {/* ── LAST UPDATED TICKER ─────────────────────────────────── */}
        {lastUpdated && (
          <Rise delay={20}>
            <View style={s.tickerRow}>
              <View style={s.tickerDot} />
              <Text style={s.tickerText}>Live · Updated {fmtTime(lastUpdated.toISOString())}</Text>
              <TouchableOpacity onPress={onRefresh} style={s.tickerRefresh}>
                <Text style={s.tickerRefreshText}>↻ Refresh</Text>
              </TouchableOpacity>
            </View>
          </Rise>
        )}

        {/* ── EMERGENCY BANNER ────────────────────────────────────── */}
        {pendingEM.length > 0 && (
          <Rise delay={40}>
            <TouchableOpacity style={s.emergencyBanner} onPress={() => router.push('/emergency')} activeOpacity={0.85}>
              <PulseDot color={colors.danger} />
              <Text style={s.emergencyText}>{pendingEM.length} pending emergency request{pendingEM.length > 1 ? 's' : ''}</Text>
              <Text style={s.emergencyArrow}>›</Text>
            </TouchableOpacity>
          </Rise>
        )}

        {/* ── VAULT HEALTH + STATS ────────────────────────────────── */}
        <Rise delay={80}>
          <View style={s.heroRow}>
            <HealthRing score={score} />
            <View style={s.heroStats}>
              {/* Documents */}
              <TouchableOpacity style={[s.statBox, { borderColor: colors.secondary + '30', backgroundColor: colors.secondary + '08' }]} onPress={() => router.push('/(tabs)/vault')} activeOpacity={0.8}>
                {initialLoad
                  ? <Skeleton w={36} h={22} />
                  : <CountUp to={docCount} color={colors.secondary} />
                }
                <Text style={s.statLbl}>Documents</Text>
              </TouchableOpacity>
              {/* Nominees */}
              <TouchableOpacity style={[s.statBox, { borderColor: '#F59E0B30', backgroundColor: '#F59E0B08' }]} onPress={() => router.push('/(tabs)/nominees')} activeOpacity={0.8}>
                {initialLoad
                  ? <Skeleton w={36} h={22} />
                  : <CountUp to={nomineeCount} color="#F59E0B" />
                }
                <Text style={s.statLbl}>Nominees</Text>
              </TouchableOpacity>
              {/* DM switch */}
              <View style={[s.statBox, { borderColor: switchColor + '30', backgroundColor: switchColor + '08' }]}>
                <PulseDot color={switchColor} />
                <Text style={s.statLbl}>DM Switch</Text>
              </View>
            </View>
          </View>
        </Rise>

        {/* ── MONTHLY SPEND ───────────────────────────────────────── */}
        <Rise delay={100}>
          <TouchableOpacity style={s.spendCard} onPress={() => router.push('/(tabs)/expenses')} activeOpacity={0.85}>
            <View style={s.spendLeft}>
              <Text style={s.spendIcon}>₹</Text>
              <View>
                <Text style={s.spendLabel}>This Month's Spending</Text>
                {initialLoad
                  ? <Skeleton w={80} h={24} r={6} />
                  : <Text style={s.spendValue}>₹{spentThisMonth >= 1000 ? (spentThisMonth / 1000).toFixed(1) + 'k' : spentThisMonth.toFixed(0)}</Text>
                }
              </View>
            </View>
            <Text style={s.spendArrow}>›</Text>
          </TouchableOpacity>
        </Rise>

        {/* ── DEAD MAN'S SWITCH COMPACT ───────────────────────────── */}
        <Rise delay={120}>
          <TouchableOpacity style={[s.dmsCard, { borderColor: switchColor + '40' }]} onPress={() => router.push('/switch/settings')} activeOpacity={0.85}>
            <View style={s.dmsLeft}>
              <View style={s.dmsRow}>
                <PulseDot color={switchColor} />
                <Text style={[s.dmsTitle, { color: switchColor }]}>
                  Dead Man's Switch — {switchPct > 80 ? '⚠ Check In Now!' : switchPct > 50 ? 'Approaching Limit' : 'All Clear'}
                </Text>
              </View>
              <View style={s.dmsBar}>
                <View style={[s.dmsBarFill, { width: `${switchPct}%` as any, backgroundColor: switchColor }]} />
              </View>
              <Text style={s.dmsSubLabel}>
                Last check-in: {lastCheckin ? fmtTime(lastCheckin) : 'Never'} · {daysSince}/{intervalDays} days
              </Text>
            </View>
            <Text style={[s.dmsCounter, { color: switchColor }]}>{Math.round(switchPct)}%</Text>
          </TouchableOpacity>
        </Rise>

        {/* ── FEATURES SHOWCASE ───────────────────────────────────── */}
        <Rise delay={190}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>Explore Features</Text>
          </View>
        </Rise>
        <Rise delay={210}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.featureScroll}
            decelerationRate="fast"
            snapToInterval={CARD_W + 14}
            snapToAlignment="start"
          >
            {FEATURES.map((item) => <FeatureCard key={item.key} item={item} />)}
          </ScrollView>
        </Rise>

        {/* ── MORE FEATURES ───────────────────────────────────────── */}
        <Rise delay={250}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>More Features</Text>
          </View>
          <View style={s.moreGrid}>
            {MINI_FEATURES.map((item) => <MiniTile key={item.label} item={item} />)}
          </View>
        </Rise>

        {/* ── TAGLINE CARD ────────────────────────────────────────── */}
        <Rise delay={280}>
          <View style={s.taglineCard}>
            <View style={[s.taglineAccent, { backgroundColor: colors.primary }]} />
            <View style={s.taglineBody}>
              <Text style={s.taglineTitle}>Your Digital Legacy, Secured</Text>
              <Text style={s.taglineSub}>
                Digital Vault protects your most important documents, health records, and finances — ensuring your loved ones have access when it matters most.
              </Text>
              <View style={s.taglinePills}>
                {['🔐 Encrypted', `👥 ${nomineeCount} Nominee${nomineeCount !== 1 ? 's' : ''}`, '⏻ Switch', '₹ Tracked'].map((t) => (
                  <View key={t} style={s.taglinePill}>
                    <Text style={s.taglinePillText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </Rise>

      </ScrollView>
    </SafeAreaView>
  );
}

// ── styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 120, gap: 18 },

  // Top bar
  topBar:    { flexDirection: 'row', alignItems: 'center' },
  hamburger: { gap: 5, justifyContent: 'center', padding: 4 },
  hLine:     { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.text },
  greeting:  { fontSize: 12, color: colors.textMuted, letterSpacing: 0.3 },
  userName:  { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.5, lineHeight: 29 },
  avatar:    { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryGlow, borderWidth: 1.5, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center', ...shadows.goldGlow },
  avatarText:{ fontSize: 15, fontWeight: '800', color: colors.primary },

  // Ticker
  tickerRow:         { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  tickerDot:         { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  tickerText:        { flex: 1, fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  tickerRefresh:     { paddingHorizontal: 8, paddingVertical: 3, backgroundColor: colors.surfaceVariant, borderRadius: radius.full },
  tickerRefreshText: { fontSize: 11, color: colors.primary, fontWeight: '700' },

  // Emergency
  emergencyBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.danger + '10', borderWidth: 1, borderColor: colors.danger + '44', borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  emergencyText:   { flex: 1, fontSize: 13, color: colors.danger, fontWeight: '600' },
  emergencyArrow:  { fontSize: 18, color: colors.danger },

  // Hero row
  heroRow:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroStats: { flex: 1, gap: 8 },
  statBox:   { borderRadius: radius.md, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12, gap: 2 },
  statLbl:   { fontSize: 10, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  // Monthly spend
  spendCard:  { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: '#00D4AA22', padding: 16, ...shadows.card },
  spendLeft:  { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  spendIcon:  { width: 44, height: 44, lineHeight: 44, textAlign: 'center', fontSize: 22, fontWeight: '900', color: '#00D4AA', backgroundColor: '#00D4AA12', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#00D4AA30' },
  spendLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  spendValue: { fontSize: 22, fontWeight: '900', color: '#00D4AA' },
  spendArrow: { fontSize: 22, color: colors.textMuted },

  // DMS
  dmsCard:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: 12 },
  dmsLeft:     { flex: 1, gap: 8 },
  dmsRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dmsTitle:    { fontSize: 11, fontWeight: '700', flex: 1, letterSpacing: 0.1 },
  dmsBar:      { height: 5, backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden' },
  dmsBarFill:  { height: '100%', borderRadius: radius.full },
  dmsSubLabel: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  dmsCounter:  { fontSize: 18, fontWeight: '900' },

  // Section header
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -4 },
  sectionLabel:  { fontSize: 11, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1.4 },
  sectionLink:   { fontSize: 12, fontWeight: '700', color: colors.primary },

  // Recent docs
  recentCard:  { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.card },
  divider:     { height: 1, backgroundColor: colors.border },
  viewAllRow:  { paddingVertical: 14, alignItems: 'center' },
  viewAllText: { fontSize: 13, fontWeight: '700', color: colors.primary },

  // Empty docs
  emptyDocs:     { alignItems: 'center', paddingVertical: 36, gap: 10 },
  emptyDocsIcon: { fontSize: 36 },
  emptyDocsText: { fontSize: 15, fontWeight: '700', color: colors.text },
  uploadBtn:     { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.full, marginTop: 4, ...shadows.goldGlow },
  uploadBtnText: { fontSize: 13, fontWeight: '800', color: '#000' },

  // Feature scroll
  featureScroll: { gap: 14, paddingRight: spacing.lg },

  // More grid
  moreGrid: { flexDirection: 'row', gap: 10, marginTop: 4 },

  // Tagline
  taglineCard:     { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row' },
  taglineAccent:   { width: 3 },
  taglineBody:     { flex: 1, padding: spacing.md, gap: 10 },
  taglineTitle:    { fontSize: 16, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  taglineSub:      { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  taglinePills:    { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  taglinePill:     { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border },
  taglinePillText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
});
