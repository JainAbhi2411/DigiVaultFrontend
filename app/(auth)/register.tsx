import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, Animated, Easing, Dimensions,
  TextInput as RNTextInput,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authAPI } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

const { width } = Dimensions.get('window');

export default function RegisterScreen() {
  const [name, setName]          = useState('');
  const [email, setEmail]        = useState('');
  const [phone, setPhone]        = useState('');
  const [password, setPassword]  = useState('');
  const [showPass, setShowPass]  = useState(false);
  const [loading, setLoading]    = useState(false);
  const [focusField, setFocus]   = useState<string | null>(null);

  const btnScale = new Animated.Value(1);
  const pressIn  = () => Animated.spring(btnScale, { toValue: 0.97, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(btnScale, { toValue: 1,    useNativeDriver: true }).start();

  const passStrength = !password ? 0 : password.length < 6 ? 1
    : (/[A-Z]/.test(password) && /[0-9]/.test(password) && password.length >= 8) ? 4
    : password.length >= 8 ? 3 : 2;
  const strengthLabel = ['', 'Too weak', 'Fair', 'Good', 'Strong'];
  const strengthColor = [colors.border, colors.danger, colors.warning, colors.primary, colors.success][passStrength];

  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields to continue.'); return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Use at least 8 characters.'); return;
    }
    setLoading(true);
    try {
      await authAPI.register({ name: name.trim(), email: email.trim(), phone: phone.trim(), password });
      Alert.alert('Vault created', 'Check your email and phone for the OTP to verify your account.', [
        { text: 'Verify now', onPress: () => router.push({ pathname: '/(auth)/otp', params: { email: email.trim(), phone: phone.trim() } }) },
      ]);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      if (msg.toLowerCase().includes('already')) {
        Alert.alert('Account exists', msg, [
          { text: 'Sign in instead', onPress: () => router.replace('/(auth)/login') },
          { text: 'Cancel', style: 'cancel' },
        ]);
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const field = (id: string) => ({
    onFocus: () => setFocus(id),
    onBlur:  () => setFocus(null),
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Header */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backRow} activeOpacity={0.6}>
            <Text style={styles.backChev}>←</Text>
            <Text style={styles.backLabel}>Sign in</Text>
          </TouchableOpacity>

          <View style={styles.headBlock}>
            <Text style={styles.pageTitle}>Create account</Text>
            <Text style={styles.pageSubtitle}>Your vault is end-to-end encrypted. We never see your data.</Text>
          </View>

          {/* Fields */}
          <View style={styles.fieldsGroup}>
            {[
              { id: 'name',  label: 'Full name',                      value: name,     onChange: setName,     kb: 'default',        ph: 'Jane Smith',           secure: false },
              { id: 'email', label: 'Email',                           value: email,    onChange: setEmail,    kb: 'email-address',  ph: 'jane@example.com',     secure: false },
              { id: 'phone', label: 'Phone (with country code)',       value: phone,    onChange: setPhone,    kb: 'phone-pad',      ph: '+91 98765 43210',      secure: false },
            ].map((f, i) => (
              <View key={f.id} style={[styles.fieldWrap, focusField === f.id && styles.fieldFocused, i > 0 && styles.fieldBorderTop]}>
                <Text style={styles.fieldLabel}>{f.label.toUpperCase()}</Text>
                <RNTextInput
                  style={styles.fieldInput}
                  value={f.value}
                  onChangeText={f.onChange}
                  keyboardType={f.kb as any}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder={f.ph}
                  placeholderTextColor={colors.textMuted}
                  {...field(f.id)}
                />
              </View>
            ))}

            {/* Password field */}
            <View style={[styles.fieldWrap, focusField === 'pw' && styles.fieldFocused, styles.fieldBorderTop]}>
              <Text style={styles.fieldLabel}>PASSWORD</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <RNTextInput
                  style={[styles.fieldInput, { flex: 1 }]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  placeholder="At least 8 characters"
                  placeholderTextColor={colors.textMuted}
                  {...field('pw')}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} activeOpacity={0.6} style={styles.eyeBtn}>
                  <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
              {/* Strength bar */}
              {password.length > 0 && (
                <View style={styles.strengthWrap}>
                  <View style={styles.strengthTrack}>
                    <View style={[styles.strengthFill, { width: `${passStrength * 25}%` as any, backgroundColor: strengthColor }]} />
                  </View>
                  <Text style={[styles.strengthLabel, { color: strengthColor }]}>{strengthLabel[passStrength]}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Info note */}
          <View style={styles.noteRow}>
            <View style={styles.noteDot} />
            <Text style={styles.noteText}>An OTP will be sent to your email and phone to verify your account.</Text>
          </View>

          {/* Submit */}
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
              onPress={handleRegister}
              onPressIn={pressIn}
              onPressOut={pressOut}
              disabled={loading}
              activeOpacity={1}
            >
              <Text style={styles.primaryBtnText}>{loading ? 'Creating vault…' : 'Create vault'}</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Sign-in link */}
          <View style={styles.signinRow}>
            <Text style={styles.signinLabel}>Already have a vault?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')} activeOpacity={0.6}>
              <Text style={styles.signinLink}> Sign in</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },

  backRow:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backChev: { fontSize: 18, color: colors.primary },
  backLabel: { fontSize: 14, color: colors.primary, fontWeight: '500' },

  headBlock: { gap: 6 },
  pageTitle:    { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },

  fieldsGroup: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fieldWrap: { backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingTop: 12, paddingBottom: 10 },
  fieldFocused: { backgroundColor: colors.surfaceVariant, borderLeftWidth: 2, borderLeftColor: colors.primary },
  fieldBorderTop: { borderTopWidth: 1, borderTopColor: colors.border },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 1.2, marginBottom: 4 },
  fieldInput: { fontSize: 16, color: colors.text, paddingVertical: 2 },
  eyeBtn: { paddingLeft: 12, paddingVertical: 4 },
  eyeText: { fontSize: 13, color: colors.primary, fontWeight: '600' },

  strengthWrap:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  strengthTrack: { flex: 1, height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  strengthFill:  { height: '100%', borderRadius: 2 },
  strengthLabel: { fontSize: 11, fontWeight: '600', minWidth: 50 },

  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  noteDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary, marginTop: 6 },
  noteText: { fontSize: 13, color: colors.textSecondary, flex: 1, lineHeight: 18 },

  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 16, alignItems: 'center',
    shadowColor: colors.primary, shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: colors.black, letterSpacing: 0.2 },

  signinRow: { flexDirection: 'row', justifyContent: 'center' },
  signinLabel: { fontSize: 14, color: colors.textSecondary },
  signinLink:  { fontSize: 14, color: colors.primary, fontWeight: '600' },
});
