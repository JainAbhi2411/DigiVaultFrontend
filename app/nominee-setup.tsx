import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, KeyboardAvoidingView, Platform,
  ScrollView, Animated, Dimensions,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../store';
import { colors, radius, spacing, shadows } from '../constants/theme';

const { width } = Dimensions.get('window');
const API = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function NomineeSetupScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { setUser, setToken } = useAuthStore();

  const [tokenInfo, setTokenInfo]   = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [password, setPassword]     = useState('');
  const [confirm, setConfirm]       = useState('');
  const [showPw, setShowPw]         = useState(false);
  const [error, setError]           = useState('');
  const [step, setStep]             = useState<'loading' | 'error' | 'setup' | 'success'>('loading');

  // Animations
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (!token) { setStep('error'); setError('Invalid link — no token found.'); setLoading(false); animateIn(); return; }
    axios.get(`${API}/auth/nominee-token/${token}`)
      .then(r => { setTokenInfo(r.data.data); setStep('setup'); animateIn(); })
      .catch(e => { setError(e?.response?.data?.message || 'Invalid or expired link.'); setStep('error'); animateIn(); })
      .finally(() => setLoading(false));
  }, [token]);

  const getStrength = (pw: string) => {
    if (pw.length === 0) return 0;
    if (pw.length < 6)  return 1;
    if (pw.length < 10) return 2;
    if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) return 4;
    return 3;
  };
  const strength = getStrength(password);
  const strengthColors = ['transparent', '#EF4444', '#F59E0B', '#3B82F6', '#10B981'];
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  const handleSetup = async () => {
    if (!password || password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm)             { setError('Passwords do not match.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const res  = await axios.post(`${API}/auth/nominee-setup`, { token, password });
      const data = res.data.data;
      await SecureStore.setItemAsync('authToken',  data.token);
      await SecureStore.setItemAsync('userData', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setStep('success');
      setTimeout(() => router.replace('/(nominee)/dashboard'), 1500);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Setup failed. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.loadingCenter}>
        <View style={styles.loadingLock}>
          <Text style={styles.loadingLockEmoji}>🔐</Text>
        </View>
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 24 }} />
        <Text style={styles.loadingText}>Verifying your access link…</Text>
      </View>
    </SafeAreaView>
  );

  if (step === 'success') return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.loadingCenter}>
        <View style={[styles.loadingLock, { backgroundColor: '#10B98122', borderColor: '#10B981' }]}>
          <Text style={styles.loadingLockEmoji}>✅</Text>
        </View>
        <Text style={[styles.loadingText, { color: '#10B981', fontSize: 20, fontWeight: '800', marginTop: 20 }]}>Account Activated!</Text>
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>Opening vault…</Text>
      </View>
    </SafeAreaView>
  );

  if (step === 'error') return (
    <SafeAreaView style={styles.safe}>
      <Animated.View style={[styles.loadingCenter, { opacity: fadeAnim }]}>
        <View style={[styles.loadingLock, { backgroundColor: '#EF444422', borderColor: '#EF4444' }]}>
          <Text style={styles.loadingLockEmoji}>⚠️</Text>
        </View>
        <Text style={styles.errTitle}>Link Invalid</Text>
        <Text style={styles.errMsg}>{error}</Text>
        <Text style={styles.errNote}>This link may have expired or already been used. Contact the vault owner for a new link.</Text>
      </Animated.View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
        >
          {/* ── Top hero ─────────────────────────────────── */}
          <View style={styles.heroSection}>
            <View style={styles.heroGlow} />
            <View style={styles.heroIconWrap}>
              <Text style={styles.heroEmoji}>🔐</Text>
            </View>
            <Text style={styles.heroTitle}>Digital Vault</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>NOMINEE ACCESS</Text>
            </View>
          </View>

          {/* ── Welcome card ─────────────────────────────── */}
          <View style={styles.welcomeCard}>
            <View style={styles.welcomeRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{(tokenInfo?.nomineeName || 'N')[0].toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeHi}>Hello, {tokenInfo?.nomineeName} 👋</Text>
                <Text style={styles.welcomeSub}>Invited by <Text style={styles.ownerHighlight}>{tokenInfo?.vaultOwnerName}</Text></Text>
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={styles.welcomeDesc}>
              <Text style={styles.ownerHighlight}>{tokenInfo?.vaultOwnerName}</Text> has granted you secure access to their Digital Vault.
              Set your password below to unlock your account and view the documents they've shared with you.
            </Text>
          </View>

          {/* ── Steps ────────────────────────────────────── */}
          <View style={styles.stepsRow}>
            {['Set Password', 'Activate', 'Access Vault'].map((s, i) => (
              <View key={s} style={styles.stepItem}>
                <View style={[styles.stepDot, i === 0 && styles.stepDotActive]}>
                  <Text style={[styles.stepNum, i === 0 && styles.stepNumActive]}>{i + 1}</Text>
                </View>
                <Text style={[styles.stepLabel, i === 0 && styles.stepLabelActive]}>{s}</Text>
              </View>
            ))}
          </View>

          {/* ── Form ─────────────────────────────────────── */}
          <View style={styles.formCard}>
            {/* Email (read-only) */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Your Email</Text>
              <View style={[styles.fieldBox, styles.fieldBoxDisabled]}>
                <Text style={styles.fieldIcon}>📧</Text>
                <Text style={styles.fieldDisabledText}>{tokenInfo?.nomineeEmail}</Text>
                <View style={styles.verifiedBadge}><Text style={styles.verifiedText}>Verified</Text></View>
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Set Password</Text>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldIcon}>🔑</Text>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="Minimum 8 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPw}
                  value={password}
                  onChangeText={setPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPw(v => !v)} style={styles.eyeBtn}>
                  <Text style={styles.eyeEmoji}>{showPw ? '🙈' : '👁'}</Text>
                </TouchableOpacity>
              </View>
              {/* Strength bar */}
              {password.length > 0 && (
                <View style={styles.strengthRow}>
                  {[1,2,3,4].map(i => (
                    <View key={i} style={[styles.strengthBar, { backgroundColor: i <= strength ? strengthColors[strength] : colors.border }]} />
                  ))}
                  <Text style={[styles.strengthLabel, { color: strengthColors[strength] }]}>{strengthLabels[strength]}</Text>
                </View>
              )}
            </View>

            {/* Confirm */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Confirm Password</Text>
              <View style={[styles.fieldBox, confirm.length > 0 && confirm !== password && { borderColor: '#EF4444' }]}>
                <Text style={styles.fieldIcon}>🔒</Text>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="Re-enter password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPw}
                  value={confirm}
                  onChangeText={setConfirm}
                  autoCapitalize="none"
                />
                {confirm.length > 0 && confirm === password && (
                  <Text style={{ color: '#10B981', fontSize: 18 }}>✓</Text>
                )}
              </View>
            </View>

            {error ? (
              <View style={styles.errBanner}>
                <Text style={styles.errBannerIcon}>⚠️</Text>
                <Text style={styles.errBannerText}>{error}</Text>
              </View>
            ) : null}

            {/* CTA */}
            <TouchableOpacity
              style={[styles.ctaBtn, submitting && { opacity: 0.65 }]}
              onPress={handleSetup}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting
                ? <ActivityIndicator color="#000" />
                : <>
                    <Text style={styles.ctaBtnText}>Activate My Account</Text>
                    <Text style={styles.ctaBtnArrow}>→</Text>
                  </>
              }
            </TouchableOpacity>

            <Text style={styles.legal}>
              By activating, you confirm you are a designated nominee and agree to the Digital Vault terms.
            </Text>
          </View>

          {/* Security note */}
          <View style={styles.securityNote}>
            <Text style={styles.securityIcon}>🛡</Text>
            <Text style={styles.securityText}>End-to-end encrypted · Secured with AES-256</Text>
          </View>
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 60 },

  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  loadingLock:   { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primaryGlow, borderWidth: 1.5, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center' },
  loadingLockEmoji: { fontSize: 40 },
  loadingText:   { fontSize: 15, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  errTitle:  { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 20 },
  errMsg:    { fontSize: 14, color: colors.warning, textAlign: 'center' },
  errNote:   { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 20, maxWidth: 280 },

  // Hero
  heroSection:  { alignItems: 'center', paddingTop: 48, paddingBottom: 32, position: 'relative' },
  heroGlow:     { position: 'absolute', top: 30, width: 200, height: 200, borderRadius: 100, backgroundColor: colors.primaryGlow, opacity: 0.5 },
  heroIconWrap: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center', ...shadows.goldGlow },
  heroEmoji:    { fontSize: 44 },
  heroTitle:    { fontSize: 30, fontWeight: '900', color: colors.text, marginTop: 16, letterSpacing: -0.5 },
  heroBadge:    { marginTop: 8, backgroundColor: colors.primary + '22', borderWidth: 1, borderColor: colors.primary + '55', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 100 },
  heroBadgeText:{ fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 1.5 },

  // Welcome card
  welcomeCard:  { marginHorizontal: spacing.lg, marginBottom: 16, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 20, ...shadows.card },
  welcomeRow:   { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary + '22', borderWidth: 1.5, borderColor: colors.primary + '55', alignItems: 'center', justifyContent: 'center' },
  avatarText:   { fontSize: 22, fontWeight: '900', color: colors.primary },
  welcomeHi:    { fontSize: 17, fontWeight: '800', color: colors.text },
  welcomeSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  ownerHighlight: { color: colors.primary, fontWeight: '700' },
  divider:      { height: 1, backgroundColor: colors.border, marginVertical: 16 },
  welcomeDesc:  { fontSize: 14, color: colors.textSecondary, lineHeight: 22 },

  // Steps
  stepsRow:     { flexDirection: 'row', justifyContent: 'center', gap: 0, marginHorizontal: spacing.lg, marginBottom: 20 },
  stepItem:     { flex: 1, alignItems: 'center', gap: 6 },
  stepDot:      { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceVariant, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepDotActive:{ backgroundColor: colors.primaryGlow, borderColor: colors.primary },
  stepNum:      { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  stepNumActive:{ color: colors.primary },
  stepLabel:    { fontSize: 10, color: colors.textMuted, fontWeight: '600', textAlign: 'center' },
  stepLabelActive: { color: colors.primary },

  // Form card
  formCard:   { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 16, ...shadows.card },
  fieldBlock: { gap: 8 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' },
  fieldBox:   { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, gap: 10 },
  fieldBoxDisabled: { opacity: 0.65 },
  fieldIcon:  { fontSize: 16 },
  fieldInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 15 },
  fieldDisabledText: { flex: 1, fontSize: 15, color: colors.textSecondary, paddingVertical: 15 },
  eyeBtn:     { padding: 8 },
  eyeEmoji:   { fontSize: 16 },
  verifiedBadge: { backgroundColor: '#10B98122', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  verifiedText:  { fontSize: 10, color: '#10B981', fontWeight: '700' },

  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  strengthBar: { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel: { fontSize: 11, fontWeight: '700', marginLeft: 4, minWidth: 40 },

  errBanner:     { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EF444418', borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: '#EF444430' },
  errBannerIcon: { fontSize: 16 },
  errBannerText: { flex: 1, fontSize: 13, color: '#EF4444', lineHeight: 18 },

  ctaBtn:     { backgroundColor: colors.primary, borderRadius: radius.xl, paddingVertical: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, ...shadows.goldGlow },
  ctaBtnText: { fontSize: 16, fontWeight: '900', color: '#000' },
  ctaBtnArrow:{ fontSize: 18, color: '#000', fontWeight: '900' },
  legal:      { fontSize: 11, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },

  securityNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24, marginBottom: 8 },
  securityIcon: { fontSize: 14 },
  securityText: { fontSize: 12, color: colors.textMuted },
});
