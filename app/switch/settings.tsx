import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { switchAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';

const INTERVALS = [7, 14, 30, 60, 90, 180, 365];

export default function SwitchSettingsScreen() {
  const [intervalDays, setIntervalDays] = useState(30);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    switchAPI.getSettings().then((r) => {
      const d = r.data.data;
      setSettings(d);
      setIntervalDays(d.checkin_interval_days);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await switchAPI.updateSettings({ checkinIntervalDays: intervalDays });
      Alert.alert('✅ Saved!', `Check-in interval set to ${intervalDays} days.`);
      const res = await switchAPI.getSettings();
      setSettings(res.data.data);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      await switchAPI.checkIn();
      Alert.alert('✅ Checked In!', 'Your activity has been recorded. The inactivity timer has been reset.');
      const res = await switchAPI.getSettings();
      setSettings(res.data.data);
    } catch {
      Alert.alert('Error', 'Could not record check-in');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.backText}>← Back</Text></TouchableOpacity>
        <Text style={styles.topBarTitle}>Dead Man's Switch</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Explanation */}
        <View style={styles.explainCard}>
          <Text style={styles.explainEmoji}>⏳</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.explainTitle}>How it works</Text>
            <Text style={styles.explainText}>
              You set a check-in interval. If you don't check in within that period, your nominees will be notified and can request emergency access.
              {'\n\n'}A warning email is sent 5 days before the deadline.
            </Text>
          </View>
        </View>

        {/* Current status */}
        {settings && (
          <View style={[styles.statusCard, settings.isOverdue && styles.statusCardDanger]}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Last Check-In</Text>
              <Text style={styles.statusValue}>{new Date(settings.last_checkin_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Days Since Check-In</Text>
              <Text style={[styles.statusValue, settings.daysSinceCheckin > 0 && { color: settings.isOverdue ? colors.danger : colors.warning }]}>{settings.daysSinceCheckin} days</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Days Remaining</Text>
              <Text style={[styles.statusValue, { color: settings.isOverdue ? colors.danger : colors.success }]}>
                {settings.isOverdue ? '⚠️ Overdue!' : `${settings.daysRemaining} days`}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Status</Text>
              <Text style={[styles.statusValue, { color: settings.status === 'active' ? colors.success : colors.danger }]}>
                {settings.status === 'active' ? '🟢 Active' : '🔴 Inactive'}
              </Text>
            </View>
          </View>
        )}

        {/* Interval picker */}
        <Text style={styles.sectionTitle}>Check-In Interval</Text>
        <Text style={styles.sectionHint}>How often must you confirm you're active?</Text>
        <View style={styles.intervalGrid}>
          {INTERVALS.map((days) => (
            <TouchableOpacity
              key={days}
              style={[styles.intervalCard, intervalDays === days && styles.intervalCardActive]}
              onPress={() => setIntervalDays(days)}
            >
              <Text style={[styles.intervalValue, intervalDays === days && styles.intervalValueActive]}>
                {days < 365 ? days : '1 yr'}
              </Text>
              <Text style={[styles.intervalUnit, intervalDays === days && { color: colors.primary }]}>
                {days === 365 ? '' : 'days'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving || loading} style={styles.saveBtn} contentStyle={styles.saveBtnContent} labelStyle={styles.saveBtnLabel}>
          Save Settings
        </Button>

        <View style={styles.divider} />

        {/* Check In Now */}
        <Text style={styles.sectionTitle}>Check In Now</Text>
        <Text style={styles.sectionHint}>Confirm you're active to reset the inactivity timer.</Text>
        <TouchableOpacity style={styles.checkInBtn} onPress={handleCheckIn} disabled={checkingIn}>
          <Text style={styles.checkInBtnText}>{checkingIn ? 'Recording...' : '✅ I\'m Active — Check In Now'}</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* ── Testing section ─────────────────────────────── */}
        <View style={styles.testBanner}>
          <Text style={styles.testBannerIcon}>🧪</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.testBannerTitle}>Testing Mode</Text>
            <Text style={styles.testBannerText}>
              Immediately sends the nominee access emails as if you had been inactive. Use this to verify your nominees receive the correct email with a working setup link.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.testBtn, testing && { opacity: 0.5 }]}
          disabled={testing}
          onPress={async () => {
            Alert.alert(
              '🧪 Send Test Emails?',
              'This will immediately email all your nominees with a test nominee-access link. Continue?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Send Now', style: 'destructive',
                  onPress: async () => {
                    setTesting(true);
                    try {
                      const res = await switchAPI.testTrigger();
                      const data = res.data.data as { nominee: string; email: string }[];
                      const list = data.map((r: any) => `• ${r.nominee} (${r.email})`).join('\n');
                      Alert.alert('✅ Emails sent!', `${res.data.message}\n\n${list}`);
                    } catch (err: any) {
                      Alert.alert('Error', err.response?.data?.message || 'Could not send test emails');
                    } finally {
                      setTesting(false);
                    }
                  },
                },
              ]
            );
          }}
        >
          <Text style={styles.testBtnText}>
            {testing ? '⏳ Sending…' : '🧪 Send Test Nominee Emails Now'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  backText: { color: colors.primary, fontSize: 16 },
  topBarTitle: { ...typography.h3 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  explainCard: { flexDirection: 'row', backgroundColor: colors.primary + '15', borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.primary + '33', alignItems: 'flex-start' },
  explainEmoji: { fontSize: 28, marginTop: 2 },
  explainTitle: { ...typography.h3, marginBottom: 4, color: colors.primary },
  explainText: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 18 },
  statusCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: 2 },
  statusCardDanger: { borderColor: colors.danger + '77', backgroundColor: colors.danger + '10' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border + '55' },
  statusLabel: { ...typography.bodySmall, color: colors.textSecondary },
  statusValue: { ...typography.bodySmall, fontWeight: '700', color: colors.text },
  sectionTitle: { ...typography.h3, marginBottom: -4 },
  sectionHint: { ...typography.caption, color: colors.textMuted },
  intervalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intervalCard: { width: 80, height: 64, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  intervalCardActive: { borderColor: colors.primary, backgroundColor: colors.primary + '18' },
  intervalValue: { fontSize: 22, fontWeight: '800', color: colors.textSecondary },
  intervalValueActive: { color: colors.primary },
  intervalUnit: { ...typography.caption, color: colors.textMuted },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.md },
  saveBtnContent: { paddingVertical: 6 },
  saveBtnLabel: { fontSize: 16, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border },
  checkInBtn: { backgroundColor: colors.success + '20', borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', borderWidth: 1.5, borderColor: colors.success + '66' },
  checkInBtnText: { color: colors.success, fontSize: 15, fontWeight: '700' },

  testBanner: { flexDirection: 'row', gap: 12, backgroundColor: colors.danger + '10', borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.danger + '44', alignItems: 'flex-start' },
  testBannerIcon: { fontSize: 22, marginTop: 2 },
  testBannerTitle: { fontWeight: '800', color: colors.danger, fontSize: 14, marginBottom: 4 },
  testBannerText: { fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
  testBtn: { backgroundColor: colors.danger + '18', borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', borderWidth: 1.5, borderColor: colors.danger + '66' },
  testBtnText: { color: colors.danger, fontSize: 15, fontWeight: '800' },
});
