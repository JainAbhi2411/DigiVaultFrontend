import { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback,
  Animated, Easing, Dimensions, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../store';
import { colors, radius, spacing } from '../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const DRAWER_W = Math.min(SCREEN_W * 0.82, 320);
const ease = Easing.bezier(0.25, 0.46, 0.45, 0.94);

// ── Menu sections ─────────────────────────────────────────────
const MENU = [
  {
    section: 'Finance',
    items: [
      { label: 'Expenses',          sub: 'Daily tracker & reports',  dest: '/(tabs)/expenses',         icon: '₹',  color: '#00D4AA' },
    ],
  },
  {
    section: 'Health',
    items: [
      { label: 'Medications',       sub: 'Prescription reminders',   dest: '/(tabs)/prescriptions',    icon: '✚',  color: '#10B981' },
      { label: 'My Doctors',        sub: 'Physician contacts',        dest: '/doctors',                 icon: '◎',  color: '#3D7EFF' },
      { label: 'Medical Reports',   sub: 'Lab results & scans',       dest: '/medical-reports',         icon: '🗂', color: '#EF4444' },
    ],
  },
  {
    section: 'Personal',
    items: [
      { label: 'Diary & Secrets',   sub: 'Private thoughts',          dest: '/(tabs)/diary',            icon: '✦',  color: '#9B59B6' },
      { label: 'Nominees',          sub: 'Trusted contacts',          dest: '/(tabs)/nominees',         icon: '◈',  color: '#F59E0B' },
    ],
  },
  {
    section: 'Security',
    items: [
      { label: "Dead Man's Switch", sub: 'Inactivity monitor',        dest: '/switch/settings',         icon: '⏻',  color: '#EF4444' },
      { label: 'Emergency Access',  sub: 'Incoming requests',         dest: '/emergency',               icon: '!',  color: '#F97316' },
    ],
  },
];

interface DrawerProps {
  visible: boolean;
  onClose: () => void;
}

export default function AppDrawer({ visible, onClose }: DrawerProps) {
  const { user, logout } = useAuthStore();
  const translateX = useRef(new Animated.Value(-DRAWER_W)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateX, { toValue: 0,         duration: 300, easing: ease, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 1,         duration: 250, easing: ease, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, { toValue: -DRAWER_W, duration: 250, easing: ease, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,         duration: 200, easing: ease, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible && (translateX as any)._value <= -DRAWER_W) return null;

  const navigate = (dest: string) => {
    onClose();
    setTimeout(() => router.push(dest as any), 280);
  };

  const initials = user?.name?.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase() || '?';

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity }]} />
      </TouchableWithoutFeedback>

      {/* Drawer panel */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => navigate('/profile')}
            activeOpacity={0.8}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>{user?.name}</Text>
            <Text style={styles.profileEmail} numberOfLines={1}>{user?.email}</Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Scrollable menu */}
        <ScrollView contentContainerStyle={styles.menuScroll} showsVerticalScrollIndicator={false}>
          {MENU.map((group) => (
            <View key={group.section} style={styles.menuGroup}>
              <Text style={styles.menuSection}>{group.section}</Text>
              {group.items.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={styles.menuItem}
                  onPress={() => navigate(item.dest)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.menuIcon, { backgroundColor: item.color + '18', borderColor: item.color + '44' }]}>
                    <Text style={[styles.menuIconText, { color: item.color }]}>{item.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    <Text style={styles.menuSub}>{item.sub}</Text>
                  </View>
                  <Text style={styles.menuCaret}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </ScrollView>

        {/* Bottom: Sign out */}
        <View style={styles.drawerFooter}>
          <View style={styles.divider} />
          <TouchableOpacity
            style={styles.signoutRow}
            onPress={() => {
              onClose();
              setTimeout(() => {
                logout();
                router.replace('/(auth)/login');
              }, 280);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.signoutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  drawer: {
    width: DRAWER_W,
    height: '100%',
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },

  profileHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingTop: 56, paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
  },
  avatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.primaryGlow,
    borderWidth: 1.5, borderColor: colors.borderGold,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  profileName:  { fontSize: 15, fontWeight: '700', color: colors.text },
  profileEmail: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  closeBtn: { fontSize: 16, color: colors.textMuted, padding: 4 },

  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },

  menuScroll: { paddingVertical: 8, paddingBottom: 16 },
  menuGroup: { paddingTop: 16, paddingHorizontal: spacing.lg, gap: 2 },
  menuSection: {
    fontSize: 9, fontWeight: '800', color: colors.textMuted,
    letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 6, marginLeft: 2,
  },

  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  menuIcon: {
    width: 36, height: 36, borderRadius: 10, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  menuIconText: { fontSize: 16, fontWeight: '700' },
  menuLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  menuSub:   { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  menuCaret: { fontSize: 18, color: colors.textMuted, lineHeight: 20 },

  drawerFooter: { paddingBottom: 36 },
  signoutRow: { paddingHorizontal: spacing.lg, paddingVertical: 16 },
  signoutText: { fontSize: 14, fontWeight: '600', color: colors.danger },
});
