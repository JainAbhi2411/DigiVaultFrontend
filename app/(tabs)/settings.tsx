import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store';
import { authAPI, switchAPI } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';
import AppDrawer from '../../components/AppDrawer';

function SettingRow({ label, sub, onPress, danger, right }: {
  label: string; sub?: string; onPress?: () => void; danger?: boolean; right?: string;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={onPress ? 0.75 : 1}>
      <View style={styles.rowInfo}>
        <Text style={[styles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {right ? <Text style={styles.rowRight}>{right}</Text> : onPress ? <Text style={styles.rowCaret}>›</Text> : null}
    </TouchableOpacity>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleCheckIn = async () => {
    try { await switchAPI.checkIn(); Alert.alert('Checked in', 'Your vault activity has been recorded.'); }
    catch { Alert.alert('Error', 'Check-in failed. Try again.'); }
  };

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
    ]);
  };

  const initials = user?.name?.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase() || '?';
  const verified = (user?.emailVerified ? '✓ Email' : '✗ Email') + '  ' + (user?.phoneVerified ? '✓ Phone' : '✗ Phone');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Page title row */}
        <View style={styles.titleRow}>
          <TouchableOpacity style={styles.hamburger} onPress={() => setDrawerOpen(true)} activeOpacity={0.7}>
            <View style={styles.hLine} />
            <View style={[styles.hLine, { width: 14 }]} />
            <View style={[styles.hLine, { width: 18 }]} />
          </TouchableOpacity>
          <Text style={[styles.pageTitle, { marginLeft: 12 }]}>Settings</Text>
        </View>

        {/* Profile card */}
        <TouchableOpacity style={styles.profileCard} onPress={() => router.push('/profile')} activeOpacity={0.85}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileInitials}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <Text style={styles.profileVerify}>{verified}</Text>
          </View>
          <Text style={styles.rowCaret}>›</Text>
        </TouchableOpacity>

        {/* Account */}
        <Section title="Account">
          <SettingRow label="Edit profile"       sub={user?.email}               onPress={() => router.push('/profile')} />
          <Divider />
          <SettingRow label="Change password"                                    onPress={() => router.push('/profile')} />
          <Divider />
          <SettingRow label="Phone number"       sub={user?.phone || 'Not set'}  onPress={() => router.push('/profile')} />
        </Section>

        {/* Security */}
        <Section title="Security">
          <SettingRow label="PIN lock"       sub="App-level PIN (coming soon)"      onPress={() => Alert.alert('Coming soon', 'PIN lock is coming in the next update.')} />
          <Divider />
          <SettingRow label="Biometric lock" sub="Face ID / Fingerprint (coming soon)" onPress={() => Alert.alert('Coming soon', 'Biometric lock is coming in the next update.')} />
        </Section>

        {/* Dead Man's Switch */}
        <Section title="Dead Man's Switch">
          <SettingRow label="Switch settings"    sub={`Check-in every ${user?.checkinIntervalDays || 30} days`} onPress={() => router.push('/switch/settings')} />
          <Divider />
          <SettingRow label="Check in now"       sub="Confirm you're active"                                    onPress={handleCheckIn} />
          <Divider />
          <SettingRow label="Emergency requests" sub="Review incoming access requests"                          onPress={() => router.push('/emergency')} />
        </Section>

        {/* Health Records */}
        <Section title="Health Records">
          <SettingRow label="My Doctors"       sub="Contact book for your physicians"        onPress={() => router.push('/doctors' as any)} />
          <Divider />
          <SettingRow label="Medical Reports"  sub="Lab results, X-rays, scan reports"       onPress={() => router.push('/medical-reports' as any)} />
        </Section>

        {/* Data */}
        <Section title="Data">
          <SettingRow label="Export data"    sub="Download vault backup (coming soon)"      onPress={() => Alert.alert('Coming soon', 'Export is coming in the next update.')} />
          <Divider />
          <SettingRow label="Delete account" sub="Permanently delete all data" onPress={() => Alert.alert('Delete account', 'Contact support to delete your account permanently.')} danger />
        </Section>

        {/* About */}
        <Section title="About">
          <SettingRow label="Digital Vault" sub="Version 1.0.0 · AES-256 Encrypted" right="1.0" />
        </Section>

        {/* Sign out */}
        <TouchableOpacity style={styles.signoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.signoutText}>Sign out</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 100, gap: 24 },

  pageTitle: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  titleRow:  { flexDirection: 'row', alignItems: 'center' },
  hamburger: { padding: 4, gap: 5, justifyContent: 'center' },
  hLine:     { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.text },

  // Profile card
  profileCard:    { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 14, borderWidth: 1, borderColor: colors.border },
  profileAvatar:  { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primaryGlow, borderWidth: 1.5, borderColor: colors.borderGold, alignItems: 'center', justifyContent: 'center' },
  profileInitials: { fontSize: 18, fontWeight: '800', color: colors.primary },
  profileInfo:    { flex: 1, gap: 2 },
  profileName:    { fontSize: 16, fontWeight: '600', color: colors.text },
  profileEmail:   { fontSize: 13, color: colors.textSecondary },
  profileVerify:  { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  // Section
  section:      { gap: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 1.2, textTransform: 'uppercase', paddingLeft: 2 },
  sectionBody:  { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },

  // Row
  row:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  rowInfo:   { flex: 1 },
  rowLabel:  { fontSize: 15, fontWeight: '500', color: colors.text },
  rowSub:    { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  rowRight:  { fontSize: 13, color: colors.textMuted },
  rowCaret:  { fontSize: 20, color: colors.textMuted, lineHeight: 22 },

  divider: { height: 1, backgroundColor: colors.border, marginLeft: 16 },

  // Sign out
  signoutBtn:  { borderWidth: 1, borderColor: colors.danger + '55', borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', backgroundColor: colors.danger + '0C' },
  signoutText: { fontSize: 15, fontWeight: '600', color: colors.danger },
});
