import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { emergencyAPI } from '../../services/api';
import { useVaultStore } from '../../store';
import { colors, typography, spacing, radius } from '../../constants/theme';

const STATUS_COLORS: Record<string, string> = {
  pending: colors.warning,
  approved: colors.success,
  rejected: colors.danger,
  expired: colors.textMuted,
};

const STATUS_LABELS: Record<string, string> = {
  pending: '🕐 Pending',
  approved: '✅ Approved',
  rejected: '❌ Rejected',
  expired: '⏰ Expired',
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

export default function EmergencyScreen() {
  const { emergencyRequests, setEmergencyRequests } = useVaultStore();
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await emergencyAPI.getAll();
      setEmergencyRequests(res.data.data);
    } catch {}
  };

  useEffect(() => { load(); }, []);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleResolve = (request: any, action: 'approve' | 'reject') => {
    const label = action === 'approve' ? 'Approve' : 'Reject';
    const color = action === 'approve' ? colors.success : colors.danger;
    Alert.alert(
      `${label} Request`,
      `${label} emergency access for ${request.nominees?.name}?${action === 'approve' ? '\n\nThey will have 7 days of access to your vault.' : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: label,
          style: action === 'reject' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await emergencyAPI.resolve(request.id, action);
              await load();
              Alert.alert('Done!', `Request has been ${action === 'approve' ? 'approved' : 'rejected'}.`);
            } catch {
              Alert.alert('Error', `Could not ${action} request`);
            }
          },
        },
      ]
    );
  };

  const pendingRequests = emergencyRequests.filter((r: any) => r.status === 'pending');
  const otherRequests = emergencyRequests.filter((r: any) => r.status !== 'pending');

  const renderItem = ({ item }: { item: any }) => {
    const statusColor = STATUS_COLORS[item.status] || colors.textMuted;
    const isPending = item.status === 'pending';

    return (
      <View style={[styles.card, isPending && styles.cardPending]}>
        {/* Header row */}
        <View style={styles.cardHeader}>
          <View style={styles.nomineeAvatar}>
            <Text style={styles.avatarText}>{item.nominees?.name?.[0]?.toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nomineeName}>{item.nominees?.name}</Text>
            <Text style={styles.nomineeEmail}>{item.nominees?.email}</Text>
            {item.nominees?.relationship && (
              <Text style={styles.nomineeRel}>{item.nominees.relationship}</Text>
            )}
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '22', borderColor: statusColor + '55' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{STATUS_LABELS[item.status]}</Text>
          </View>
        </View>

        {/* Time */}
        <Text style={styles.timeText}>Requested {timeAgo(item.requested_at)}</Text>

        {/* Reason */}
        {item.reason && (
          <View style={styles.reasonCard}>
            <Text style={styles.reasonLabel}>Reason provided:</Text>
            <Text style={styles.reasonText}>"{item.reason}"</Text>
          </View>
        )}

        {/* Access granted until */}
        {item.status === 'approved' && item.access_granted_until && (
          <View style={styles.accessCard}>
            <Text style={styles.accessText}>
              🔓 Access granted until {new Date(item.access_granted_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
          </View>
        )}

        {/* Action buttons for pending */}
        {isPending && (
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.rejectBtn} onPress={() => handleResolve(item, 'reject')}>
              <Text style={styles.rejectBtnText}>❌ Reject</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.approveBtn} onPress={() => handleResolve(item, 'approve')}>
              <Text style={styles.approveBtnText}>✅ Approve Access</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.backText}>← Back</Text></TouchableOpacity>
        <Text style={styles.topBarTitle}>Emergency Access</Text>
        <View style={{ width: 60 }} />
      </View>

      <FlatList
        data={[...pendingRequests, ...otherRequests]}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {pendingRequests.length > 0 && (
              <View style={styles.alertBanner}>
                <Text style={styles.alertText}>
                  🚨 {pendingRequests.length} pending request{pendingRequests.length > 1 ? 's' : ''} require your attention
                </Text>
              </View>
            )}
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>📋 About Emergency Access</Text>
              <Text style={styles.infoText}>
                Your nominees can request emergency access when they believe you need help or in case of emergency. You can approve or reject these requests. Approved access expires after 7 days.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🛡️</Text>
            <Text style={styles.emptyTitle}>No requests yet</Text>
            <Text style={styles.emptySubtitle}>Emergency access requests from your nominees will appear here</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  backText: { color: colors.primary, fontSize: 16 },
  topBarTitle: { ...typography.h3 },
  listContent: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },
  listHeader: { gap: spacing.md, marginBottom: spacing.sm },
  alertBanner: { backgroundColor: colors.danger + '22', borderWidth: 1, borderColor: colors.danger + '55', borderRadius: radius.md, padding: spacing.md },
  alertText: { ...typography.body, color: colors.danger, fontWeight: '700' },
  infoCard: { backgroundColor: colors.primary + '12', borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.primary + '33' },
  infoTitle: { ...typography.h3, color: colors.primary, marginBottom: 4 },
  infoText: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 18 },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  cardPending: { borderColor: colors.warning + '88', backgroundColor: colors.warning + '08' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  nomineeAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.secondary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  nomineeName: { ...typography.h3 },
  nomineeEmail: { ...typography.caption },
  nomineeRel: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, alignSelf: 'flex-start' },
  statusText: { fontSize: 11, fontWeight: '700' },
  timeText: { ...typography.caption, color: colors.textMuted },
  reasonCard: { backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.sm, gap: 2 },
  reasonLabel: { ...typography.caption, color: colors.textMuted },
  reasonText: { ...typography.bodySmall, fontStyle: 'italic' },
  accessCard: { backgroundColor: colors.success + '15', borderRadius: radius.md, padding: spacing.sm },
  accessText: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  rejectBtn: { flex: 1, backgroundColor: colors.danger + '18', borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.danger + '44' },
  rejectBtnText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  approveBtn: { flex: 2, backgroundColor: colors.success, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  approveBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  emptyState: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { ...typography.h2 },
  emptySubtitle: { ...typography.bodySmall, textAlign: 'center', color: colors.textSecondary },
});
