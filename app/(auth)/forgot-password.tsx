import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<'email' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendReset = async () => {
    if (!email.trim()) { Alert.alert('Error', 'Please enter your email address'); return; }
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email.trim())) { Alert.alert('Error', 'Enter a valid email address'); return; }

    setLoading(true);
    try {
      // Send OTP to email for password reset
      await authAPI.resendOtp({ email: email.trim(), type: 'email' });
      setStep('done');
    } catch (err: any) {
      // If the account doesn't exist the backend will return an error
      Alert.alert('Error', err.response?.data?.message || 'Could not send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Back */}
        <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back to Login</Text>
        </TouchableOpacity>

        {/* Icon */}
        <View style={styles.iconBox}>
          <Text style={styles.iconEmoji}>{step === 'done' ? '✉️' : '🔑'}</Text>
        </View>

        {step === 'email' ? (
          <>
            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.subtitle}>
              Enter your registered email address. We'll send you a verification code to reset your password.
            </Text>

            <TextInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={colors.primary}
              textColor={colors.text}
              theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
              left={<TextInput.Icon icon="email" color={colors.textSecondary} />}
            />

            <Button
              mode="contained"
              onPress={handleSendReset}
              loading={loading}
              disabled={loading}
              style={styles.btn}
              contentStyle={styles.btnContent}
              labelStyle={styles.btnLabel}
            >
              Send Reset Code
            </Button>

            <View style={styles.hintCard}>
              <Text style={styles.hintText}>
                💡 After receiving the code, go back to the login screen and use the OTP verification flow to reset your password.
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.title}>Check your email!</Text>
            <Text style={styles.subtitle}>
              We've sent a verification OTP to:
            </Text>
            <View style={styles.emailHighlight}>
              <Text style={styles.emailHighlightText}>{email}</Text>
            </View>
            <Text style={styles.subtitle}>
              Enter that code on the OTP verification screen to proceed. The code expires in 10 minutes.
            </Text>

            <TouchableOpacity
              style={styles.btn}
              onPress={() => router.replace({ pathname: '/(auth)/otp', params: { email, mode: 'email' } })}
            >
              <Text style={styles.btnText}>Enter OTP →</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.resendRow} onPress={() => { setStep('email'); }}>
              <Text style={styles.resendText}>Try a different email</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.lg, minHeight: '100%' },
  backRow: { alignSelf: 'flex-start' },
  backText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  iconBox: {
    alignSelf: 'center', width: 88, height: 88, borderRadius: 24,
    backgroundColor: colors.primary + '20', borderWidth: 1, borderColor: colors.primary + '44',
    justifyContent: 'center', alignItems: 'center', marginVertical: spacing.md,
  },
  iconEmoji: { fontSize: 40 },
  title: { ...typography.h1, textAlign: 'center' },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  input: { backgroundColor: colors.surface },
  btn: {
    backgroundColor: colors.primary, borderRadius: radius.xl,
    paddingVertical: 4, alignItems: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  btnContent: { paddingVertical: 8 },
  btnLabel: { fontSize: 16, fontWeight: '700' },
  btnText: { color: colors.white, fontSize: 16, fontWeight: '700', paddingVertical: 14 },
  emailHighlight: {
    alignSelf: 'center', backgroundColor: colors.primary + '20',
    borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.primary + '44',
  },
  emailHighlightText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  hintCard: {
    backgroundColor: colors.surfaceVariant, borderRadius: radius.md, padding: spacing.md,
  },
  hintText: { ...typography.bodySmall, lineHeight: 18 },
  resendRow: { alignSelf: 'center', padding: spacing.sm },
  resendText: { color: colors.primary, fontWeight: '600' },
});
