import { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, Animated, Easing, Dimensions,
  TextInput as RNTextInput,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { authAPI } from '../../services/api';
import { useAuthStore } from '../../store';
import { colors, radius, spacing } from '../../constants/theme';

const { width } = Dimensions.get('window');
const ease = Easing.bezier(0.25, 0.46, 0.45, 0.94);

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword]     = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [loading, setLoading]       = useState(false);
  const [focusId, setFocusId]       = useState(false);
  const [focusPw, setFocusPw]       = useState(false);
  const { setUser, setToken }       = useAuthStore();

  const containerAnim = useRef(new Animated.Value(0)).current;
  const formAnim      = useRef(new Animated.Value(32)).current;
  const btnScale      = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.stagger(60, [
      Animated.timing(containerAnim, { toValue: 1, duration: 500, easing: ease, useNativeDriver: true }),
      Animated.timing(formAnim, { toValue: 0, duration: 600, easing: ease, useNativeDriver: true }),
    ]).start();
  }, []);

  const pressIn  = () => Animated.spring(btnScale, { toValue: 0.97, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(btnScale, { toValue: 1,    useNativeDriver: true }).start();

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      Alert.alert('Sign In', 'Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.login({ email: identifier.trim(), password });
      const { token, user } = res.data.data;
      await SecureStore.setItemAsync('authToken', token);
      await SecureStore.setItemAsync('userData', JSON.stringify(user));
      setToken(token);
      setUser(user);
      // Nominees get their own restricted dashboard
      if (user.isNominee) {
        router.replace('/(nominee)/dashboard');
      } else {
        router.replace('/(tabs)/dashboard');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Sign in failed. Please try again.';
      if (err.response?.data?.data?.needsVerification) {
        Alert.alert('Verify Account', msg, [
          { text: 'Verify Now', onPress: () => router.push({ pathname: '/(auth)/otp', params: { email: identifier } }) },
          { text: 'Later', style: 'cancel' },
        ]);
      } else {
        Alert.alert('Sign In Failed', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand header */}
          <Animated.View style={[styles.brand, { opacity: containerAnim }]}>
            <View style={styles.lockMark}>
              <View style={styles.lockShackle} />
              <View style={styles.lockBody}>
                <View style={styles.lockKh} />
              </View>
            </View>
            <View style={{ gap: 3 }}>
              <Text style={styles.brandName}>Digital Vault</Text>
              <Text style={styles.brandSub}>Secure personal vault</Text>
            </View>
          </Animated.View>

          {/* Form */}
          <Animated.View style={[styles.formWrap, { opacity: containerAnim, transform: [{ translateY: formAnim }] }]}>
            <Text style={styles.pageTitle}>Sign in</Text>
            <Text style={styles.pageSubtitle}>Welcome back. Enter your credentials below.</Text>

            {/* Custom flat inputs — feel more native */}
            <View style={styles.fieldsGroup}>
              <View style={[styles.fieldWrap, focusId && styles.fieldFocused]}>
                <Text style={styles.fieldLabel}>Email or Phone</Text>
                <RNTextInput
                  style={styles.fieldInput}
                  value={identifier}
                  onChangeText={setIdentifier}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholderTextColor={colors.textMuted}
                  placeholder="you@example.com"
                  onFocus={() => setFocusId(true)}
                  onBlur={() => setFocusId(false)}
                />
              </View>

              <View style={[styles.fieldWrap, focusPw && styles.fieldFocused]}>
                <Text style={styles.fieldLabel}>Password</Text>
                <View style={styles.pwRow}>
                  <RNTextInput
                    style={[styles.fieldInput, { flex: 1 }]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPass}
                    autoCapitalize="none"
                    placeholderTextColor={colors.textMuted}
                    placeholder="••••••••"
                    onFocus={() => setFocusPw(true)}
                    onBlur={() => setFocusPw(false)}
                  />
                  <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn} activeOpacity={0.6}>
                    <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.forgotLink}
              onPress={() => router.push('/(auth)/forgot-password')}
              activeOpacity={0.6}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Primary button */}
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
                onPress={handleLogin}
                onPressIn={pressIn}
                onPressOut={pressOut}
                disabled={loading}
                activeOpacity={1}
              >
                {loading ? (
                  <Text style={styles.primaryBtnText}>Signing in…</Text>
                ) : (
                  <Text style={styles.primaryBtnText}>Sign in</Text>
                )}
              </TouchableOpacity>
            </Animated.View>

            {/* Divider */}
            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.orLine} />
            </View>

            {/* Secondary action */}
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => router.push('/(auth)/register')}
              activeOpacity={0.75}
            >
              <Text style={styles.secondaryBtnText}>Create a new vault</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Footer trust marks */}
          <Animated.View style={[styles.footer, { opacity: containerAnim }]}>
            <Text style={styles.footerText}>Protected with AES-256 encryption</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const LK = Math.min(width * 0.09, 38);
const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl },

  // Brand row
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  lockMark: { alignItems: 'center' },
  lockShackle: {
    width: LK * 0.54, height: LK * 0.38, borderWidth: 2.5, borderColor: colors.primary,
    borderTopLeftRadius: LK * 0.27, borderTopRightRadius: LK * 0.27,
    borderBottomWidth: 0, marginBottom: -1,
  },
  lockBody: {
    width: LK, height: LK * 0.65,
    backgroundColor: colors.surfaceVariant, borderRadius: LK * 0.12,
    borderWidth: 1.5, borderColor: colors.borderGold,
    alignItems: 'center', justifyContent: 'center',
  },
  lockKh: { width: LK * 0.16, height: LK * 0.28, backgroundColor: colors.primary, opacity: 0.85, borderRadius: 3 },
  brandName: { fontSize: 17, fontWeight: '600', color: colors.text, letterSpacing: 0.3 },
  brandSub:  { fontSize: 12, color: colors.textMuted, letterSpacing: 0.2 },

  // Form section
  formWrap: { gap: spacing.lg },
  pageTitle:    { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: colors.textSecondary, marginTop: -8, lineHeight: 20 },

  // Fields
  fieldsGroup: { gap: 1, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fieldWrap: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md, paddingTop: 12, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  fieldFocused: { backgroundColor: colors.surfaceVariant, borderLeftWidth: 2, borderLeftColor: colors.primary },
  fieldLabel:  { fontSize: 11, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  fieldInput:  { fontSize: 16, color: colors.text, paddingVertical: 2 },
  pwRow:       { flexDirection: 'row', alignItems: 'center' },
  eyeBtn:      { paddingLeft: 12, paddingVertical: 4 },
  eyeText:     { fontSize: 13, color: colors.primary, fontWeight: '600' },

  forgotLink: { alignSelf: 'flex-end', marginTop: -4 },
  forgotText: { fontSize: 13, color: colors.primary, fontWeight: '500' },

  // Buttons
  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 16, alignItems: 'center',
    shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: colors.black, letterSpacing: 0.2 },

  orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  orText: { fontSize: 12, color: colors.textMuted },

  secondaryBtn: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 14, alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryBtnText: { fontSize: 15, fontWeight: '600', color: colors.text, letterSpacing: 0.1 },

  footer: { alignItems: 'center' },
  footerText: { fontSize: 11, color: colors.textMuted, letterSpacing: 0.3 },
});
