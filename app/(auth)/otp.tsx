import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput as RNTextInput, TouchableOpacity, Alert } from 'react-native';
import { Button } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

export default function OTPScreen() {
  const { email, phone } = useLocalSearchParams<{ email: string; phone?: string }>();
  const [emailOtp, setEmailOtp] = useState(['', '', '', '', '', '']);
  const [phoneOtp, setPhoneOtp] = useState(['', '', '', '', '', '']);
  const [activeTab, setActiveTab] = useState<'email' | 'phone'>('email');
  const [loading, setLoading] = useState(false);
  const emailRefs = useRef<RNTextInput[]>([]);
  const phoneRefs = useRef<RNTextInput[]>([]);

  const handleOtpChange = (index: number, value: string, isEmail: boolean) => {
    const otp = isEmail ? [...emailOtp] : [...phoneOtp];
    otp[index] = value.slice(-1);
    isEmail ? setEmailOtp(otp) : setPhoneOtp(otp);
    const refs = isEmail ? emailRefs : phoneRefs;
    if (value && index < 5) refs.current[index + 1]?.focus();
    if (!value && index > 0) refs.current[index - 1]?.focus();
  };

  const verifyEmail = async () => {
    const code = emailOtp.join('');
    if (code.length < 6) { Alert.alert('Error', 'Please enter the complete 6-digit OTP'); return; }
    setLoading(true);
    try {
      await authAPI.verifyEmailOtp({ email, otp: code });
      Alert.alert('✅ Email Verified!', 'Your email has been verified successfully.', [
        { text: 'Verify Phone', onPress: () => setActiveTab('phone') },
        { text: 'Login Now', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.response?.data?.message || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  const verifyPhone = async () => {
    const code = phoneOtp.join('');
    if (code.length < 6) { Alert.alert('Error', 'Please enter the complete 6-digit OTP'); return; }
    setLoading(true);
    try {
      await authAPI.verifyPhoneOtp({ phone, otp: code });
      Alert.alert('✅ Phone Verified!', 'Both email and phone verified. You can now log in.', [
        { text: 'Login', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.response?.data?.message || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  const resendOtp = async (type: 'email' | 'phone') => {
    try {
      await authAPI.resendOtp(type === 'email' ? { email, type } : { phone, type });
      Alert.alert('Sent!', `A new OTP has been sent to your ${type}.`);
    } catch { Alert.alert('Error', 'Failed to resend OTP'); }
  };

  const renderOtpInputs = (otp: string[], isEmail: boolean) => {
    const refs = isEmail ? emailRefs : phoneRefs;
    return (
      <View style={styles.otpRow}>
        {otp.map((digit, i) => (
          <RNTextInput
            key={i}
            ref={(r) => { if (r) refs.current[i] = r; }}
            style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
            value={digit}
            onChangeText={(v) => handleOtpChange(i, v, isEmail)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
          />
        ))}
      </View>
    );
  };

  const isEmail = activeTab === 'email';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.logoBox}><Text style={styles.logoEmoji}>📨</Text></View>
        <Text style={styles.title}>Verify Your Account</Text>
        <Text style={styles.subtitle}>
          {isEmail ? `OTP sent to ${email}` : `OTP sent to ${phone}`}
        </Text>
        <Text style={styles.hintText}>💡 Check your console if SMTP is not configured</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['email', 'phone'] as const).map((tab) => (
          <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'email' ? '📧 Email OTP' : '📱 Phone OTP'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.body}>
        {renderOtpInputs(isEmail ? emailOtp : phoneOtp, isEmail)}

        <Button
          mode="contained"
          onPress={isEmail ? verifyEmail : verifyPhone}
          loading={loading}
          disabled={loading}
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
        >
          Verify {isEmail ? 'Email' : 'Phone'}
        </Button>

        <TouchableOpacity onPress={() => resendOtp(activeTab)} style={styles.resendLink}>
          <Text style={styles.resendText}>Didn't receive OTP? <Text style={{ color: colors.primary }}>Resend</Text></Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  header: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.lg },
  logoBox: { width: 72, height: 72, borderRadius: 20, backgroundColor: colors.warning + '20', borderWidth: 1, borderColor: colors.warning + '55', justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  logoEmoji: { fontSize: 32 },
  title: { ...typography.h1, marginBottom: 4 },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  hintText: { ...typography.caption, color: colors.warning, marginTop: 8, backgroundColor: colors.warning + '15', paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.full },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 4, marginBottom: spacing.xl },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md },
  tabActive: { backgroundColor: colors.primary },
  tabText: { ...typography.bodySmall, color: colors.textSecondary },
  tabTextActive: { color: colors.white, fontWeight: '700' },
  body: { alignItems: 'center', gap: spacing.lg },
  otpRow: { flexDirection: 'row', gap: 10 },
  otpBox: { width: 48, height: 56, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 24, textAlign: 'center', fontWeight: '700' },
  otpBoxFilled: { borderColor: colors.primary, backgroundColor: colors.primary + '18' },
  button: { backgroundColor: colors.primary, borderRadius: radius.md, alignSelf: 'stretch' },
  buttonContent: { paddingVertical: 6 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  resendLink: { paddingVertical: spacing.sm },
  resendText: { ...typography.body, color: colors.textSecondary },
});
