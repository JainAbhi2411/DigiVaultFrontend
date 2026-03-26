import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authAPI } from '../services/api';
import { useAuthStore } from '../store';
import { colors, typography, spacing, radius } from '../constants/theme';

export default function ProfileEditScreen() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  // Change password state
  const [showChangePass, setShowChangePass] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const handleSaveProfile = async () => {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return; }
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({ name: name.trim(), phone: phone.trim() || undefined });
      setUser(res.data.data);
      Alert.alert('✅ Profile Updated!', 'Your profile has been saved successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPass) { Alert.alert('Error', 'Enter your current password'); return; }
    if (newPass.length < 8) { Alert.alert('Error', 'New password must be at least 8 characters'); return; }
    if (newPass !== confirmPass) { Alert.alert('Error', 'New passwords do not match'); return; }
    setChangingPass(true);
    try {
      await authAPI.changePassword({ currentPassword: currentPass, newPassword: newPass });
      Alert.alert('✅ Password Changed!', 'Your password has been updated. Please log in again with your new password.');
      setCurrentPass(''); setNewPass(''); setConfirmPass('');
      setShowChangePass(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not change password');
    } finally {
      setChangingPass(false);
    }
  };

  const avatarLetter = name.trim() ? name.trim()[0].toUpperCase() : 'U';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSaveProfile} disabled={saving}>
          <Text style={[styles.saveText, saving && { opacity: 0.3 }]}>{saving ? 'Saving…' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Avatar + verification badges */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, user?.emailVerified ? styles.badgeGreen : styles.badgeRed]}>
              <Text style={styles.badgeText}>{user?.emailVerified ? '✓ Email Verified' : '✗ Email Unverified'}</Text>
            </View>
            <View style={[styles.badge, user?.phoneVerified ? styles.badgeGreen : styles.badgeRed]}>
              <Text style={styles.badgeText}>{user?.phoneVerified ? '✓ Phone Verified' : '✗ Phone Unverified'}</Text>
            </View>
          </View>
        </View>

        {/* Personal Info */}
        <Text style={styles.sectionLabel}>Personal Information</Text>
        <View style={styles.card}>
          <TextInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.input}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            textColor={colors.text}
            theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
            left={<TextInput.Icon icon="account" color={colors.textSecondary} />}
          />

          <View style={styles.readonlyRow}>
            <TextInput.Icon icon="email" color={colors.textMuted} />
            <View style={styles.readonlyInfo}>
              <Text style={styles.readonlyLabel}>Email Address</Text>
              <Text style={styles.readonlyValue}>{user?.email}</Text>
            </View>
            <Text style={styles.readonlyHint}>Cannot be changed</Text>
          </View>

          <TextInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            mode="outlined"
            keyboardType="phone-pad"
            style={styles.input}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            textColor={colors.text}
            placeholder="+91XXXXXXXXXX"
            theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
            left={<TextInput.Icon icon="phone" color={colors.textSecondary} />}
          />
        </View>

        <Button
          mode="contained"
          onPress={handleSaveProfile}
          loading={saving}
          disabled={saving}
          style={styles.saveBtn}
          contentStyle={{ paddingVertical: 6 }}
          labelStyle={{ fontSize: 15, fontWeight: '700' }}
        >
          Save Profile Changes
        </Button>

        {/* Change Password */}
        <TouchableOpacity
          style={styles.changePassRow}
          onPress={() => setShowChangePass(!showChangePass)}
        >
          <Text style={styles.changePassLabel}>🔑 Change Password</Text>
          <Text style={styles.changePassChevron}>{showChangePass ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {showChangePass && (
          <View style={styles.card}>
            <TextInput
              label="Current Password"
              value={currentPass}
              onChangeText={setCurrentPass}
              mode="outlined"
              secureTextEntry
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={colors.primary}
              textColor={colors.text}
              theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
              left={<TextInput.Icon icon="lock" color={colors.textSecondary} />}
            />
            <TextInput
              label="New Password"
              value={newPass}
              onChangeText={setNewPass}
              mode="outlined"
              secureTextEntry
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={colors.primary}
              textColor={colors.text}
              theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
              left={<TextInput.Icon icon="lock-reset" color={colors.textSecondary} />}
            />
            <TextInput
              label="Confirm New Password"
              value={confirmPass}
              onChangeText={setConfirmPass}
              mode="outlined"
              secureTextEntry
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={newPass === confirmPass && confirmPass.length > 0 ? colors.success : colors.primary}
              textColor={colors.text}
              theme={{ colors: { onSurfaceVariant: colors.textSecondary } }}
              left={<TextInput.Icon icon="shield-check" color={colors.textSecondary} />}
            />

            <View style={styles.passRequirements}>
              {[
                { check: newPass.length >= 8, label: 'At least 8 characters' },
                { check: /[A-Z]/.test(newPass), label: 'One uppercase letter' },
                { check: /[0-9]/.test(newPass), label: 'One number' },
                { check: newPass === confirmPass && confirmPass.length > 0, label: 'Passwords match' },
              ].map((req) => (
                <View key={req.label} style={styles.reqRow}>
                  <Text style={[styles.reqDot, { color: req.check ? colors.success : colors.textMuted }]}>
                    {req.check ? '✓' : '○'}
                  </Text>
                  <Text style={[styles.reqLabel, { color: req.check ? colors.success : colors.textMuted }]}>
                    {req.label}
                  </Text>
                </View>
              ))}
            </View>

            <Button
              mode="contained"
              onPress={handleChangePassword}
              loading={changingPass}
              disabled={changingPass}
              style={{ backgroundColor: colors.secondary, borderRadius: radius.md }}
              contentStyle={{ paddingVertical: 4 }}
              labelStyle={{ fontSize: 14, fontWeight: '700' }}
            >
              Update Password
            </Button>
          </View>
        )}

        {/* Account info */}
        <Text style={styles.sectionLabel}>Account Info</Text>
        <View style={styles.infoCard}>
          {[
            { label: 'Account Created', value: user?.lastCheckinAt ? 'Member' : '—' },
            { label: 'User ID', value: user?.id?.split('-')[0].toUpperCase() || '—' },
            { label: 'Check-in Interval', value: `Every ${user?.checkinIntervalDays || 30} days` },
          ].map((row) => (
            <View key={row.label} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{row.label}</Text>
              <Text style={styles.infoValue}>{row.value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backText: { color: colors.primary, fontSize: 16 },
  topBarTitle: { ...typography.h3 },
  saveText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 80 },

  avatarSection: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  avatarCircle: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 5,
  },
  avatarText: { color: colors.white, fontSize: 34, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  badgeGreen: { backgroundColor: colors.success + '22' },
  badgeRed: { backgroundColor: colors.danger + '22' },
  badgeText: { fontSize: 11, fontWeight: '600', color: colors.text },

  sectionLabel: {
    ...typography.caption, color: colors.textMuted, textTransform: 'uppercase',
    letterSpacing: 0.8, fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg,
    gap: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  input: { backgroundColor: colors.background },

  readonlyRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border + '55',
  },
  readonlyInfo: { flex: 1 },
  readonlyLabel: { ...typography.caption, color: colors.textMuted },
  readonlyValue: { ...typography.body, fontWeight: '600', color: colors.textSecondary },
  readonlyHint: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic' },

  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.xl },

  changePassRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  changePassLabel: { ...typography.body, fontWeight: '600' },
  changePassChevron: { color: colors.textMuted, fontSize: 13 },

  passRequirements: { gap: 4, paddingHorizontal: 2 },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reqDot: { fontSize: 14, width: 18, textAlign: 'center' },
  reqLabel: { ...typography.bodySmall },

  infoCard: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border + '55',
  },
  infoLabel: { ...typography.bodySmall, color: colors.textSecondary },
  infoValue: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },
});
