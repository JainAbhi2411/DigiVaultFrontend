import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../store';
import { colors } from '../constants/theme';

const { width, height } = Dimensions.get('window');

export default function IndexScreen() {
  const { isAuthenticated, isLoading, loadStoredAuth } = useAuthStore();

  // Animation values
  const logoOpacity  = useRef(new Animated.Value(0)).current;
  const logoY        = useRef(new Animated.Value(20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY       = useRef(new Animated.Value(16)).current;
  const subOpacity   = useRef(new Animated.Value(0)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const line1        = useRef(new Animated.Value(0)).current;
  const line2        = useRef(new Animated.Value(0)).current;
  const dotScale     = useRef(new Animated.Value(0)).current;

  const ease = Easing.bezier(0.25, 0.46, 0.45, 0.94); // ease-out-quart

  useEffect(() => {
    loadStoredAuth();

    Animated.stagger(80, [
      // Logo
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 500, easing: ease, useNativeDriver: true }),
        Animated.timing(logoY,       { toValue: 0, duration: 600, easing: ease, useNativeDriver: true }),
      ]),
      // Horizontal lines
      Animated.timing(line1, { toValue: 1, duration: 400, easing: ease, useNativeDriver: false }),
      // Title
      Animated.parallel([
        Animated.timing(titleOpacity, { toValue: 1, duration: 500, easing: ease, useNativeDriver: true }),
        Animated.timing(titleY,       { toValue: 0, duration: 600, easing: ease, useNativeDriver: true }),
      ]),
      // Subtitle
      Animated.timing(subOpacity, { toValue: 1, duration: 400, easing: ease, useNativeDriver: true }),
      // Second line
      Animated.timing(line2, { toValue: 1, duration: 400, easing: ease, useNativeDriver: false }),
      // Badges
      Animated.timing(badgeOpacity, { toValue: 1, duration: 400, easing: ease, useNativeDriver: true }),
      // Dot pulse
      Animated.spring(dotScale, { toValue: 1, tension: 180, friction: 12, useNativeDriver: true }),
    ]).start();

    // Pulse loop on the dot
    setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotScale, { toValue: 1.3, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(dotScale, { toValue: 1,   duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    }, 2000);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      const t = setTimeout(() => {
        router.replace(isAuthenticated ? '/(tabs)/dashboard' : '/(auth)/login');
      }, 2800);
      return () => clearTimeout(t);
    }
  }, [isLoading, isAuthenticated]);

  const lineW1 = line1.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const lineW2 = line2.interpolate({ inputRange: [0, 1], outputRange: ['0%', '60%'] });

  return (
    <View style={styles.container}>
      {/* Subtle radial vignette */}
      <View style={styles.vignette} />

      {/* Corner marks — architectural detail */}
      <View style={[styles.mark, styles.markTL]} />
      <View style={[styles.mark, styles.markBR]} />

      {/* Main content — centered column */}
      <View style={styles.center}>
        {/* Lock icon — clean, refined */}
        <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ translateY: logoY }] }]}>
          <View style={styles.lockOuter}>
            <View style={styles.lockShackle} />
            <View style={styles.lockBody}>
              <View style={styles.lockKeyhole} />
            </View>
          </View>
          {/* Live status dot */}
          <Animated.View style={[styles.statusDot, { transform: [{ scale: dotScale }] }]} />
        </Animated.View>

        {/* Top divider */}
        <Animated.View style={[styles.divider, { width: lineW1 }]} />

        {/* App name */}
        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }], alignItems: 'center', gap: 6 }}>
          <Text style={styles.appName}>Digital Vault</Text>
          <Text style={styles.tagline}>Private. Encrypted. Yours.</Text>
        </Animated.View>

        {/* Bottom divider */}
        <Animated.View style={[styles.divider, { width: lineW2, alignSelf: 'center' }]} />

        {/* Trust marks */}
        <Animated.View style={[styles.trustRow, { opacity: badgeOpacity }]}>
          {['AES-256', 'Zero-Knowledge', 'Local-First'].map((t, i) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {i > 0 && <View style={styles.trustSep} />}
              <Text style={styles.trustText}>{t}</Text>
            </View>
          ))}
        </Animated.View>
      </View>

      {/* Bottom version label */}
      <Animated.Text style={[styles.version, { opacity: badgeOpacity }]}>Version 1.0</Animated.Text>
    </View>
  );
}

const LOCK_W = Math.min(width * 0.16, 68);
const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    borderWidth: 0,
    // Subtle dark edge created with a wide transparent border trick
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 120,
  },
  // Minimal corner marks
  mark: { position: 'absolute', width: 20, height: 20, borderColor: colors.primary, opacity: 0.35 },
  markTL: { top: 52, left: 28, borderTopWidth: 1.5, borderLeftWidth: 1.5 },
  markBR: { bottom: 52, right: 28, borderBottomWidth: 1.5, borderRightWidth: 1.5 },

  center: { alignItems: 'center', gap: 20 },

  // Hand-drawn-style lock icon
  logoWrap: { alignItems: 'center', marginBottom: 4 },
  lockOuter: { alignItems: 'center' },
  lockShackle: {
    width: LOCK_W * 0.55, height: LOCK_W * 0.42,
    borderWidth: 3, borderColor: colors.primary,
    borderTopLeftRadius: LOCK_W * 0.28,
    borderTopRightRadius: LOCK_W * 0.28,
    borderBottomWidth: 0,
    marginBottom: -2,
  },
  lockBody: {
    width: LOCK_W, height: LOCK_W * 0.7,
    backgroundColor: colors.surfaceVariant,
    borderRadius: LOCK_W * 0.14,
    borderWidth: 1.5, borderColor: colors.borderGold,
    alignItems: 'center', justifyContent: 'center',
  },
  lockKeyhole: {
    width: LOCK_W * 0.18, height: LOCK_W * 0.3,
    backgroundColor: colors.primary, opacity: 0.8,
    borderRadius: LOCK_W * 0.1,
    marginTop: 2,
  },
  statusDot: {
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginTop: 10,
    shadowColor: colors.success,
    shadowRadius: 6, shadowOpacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
  },

  divider: { height: 1, backgroundColor: colors.border, alignSelf: 'flex-start' },

  appName: {
    fontSize: Math.min(width * 0.082, 34),
    fontWeight: '300',
    color: colors.text,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 13,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    fontWeight: '400',
  },

  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 0 },
  trustSep: { width: 1, height: 10, backgroundColor: colors.border, marginHorizontal: 10 },
  trustText: { fontSize: 10, color: colors.textMuted, letterSpacing: 1, fontWeight: '500' },

  version: { position: 'absolute', bottom: 36, fontSize: 11, color: colors.textMuted, letterSpacing: 0.5 },
});
