import { useState, useEffect, useRef } from 'react';
import {
  Modal, View, Text, TouchableOpacity, StyleSheet,
  Animated, Pressable,
} from 'react-native';
import { colors, radius, spacing, shadows } from '../constants/theme';

interface PinModalProps {
  visible: boolean;
  mode: 'setup' | 'verify';
  title?: string;
  subtitle?: string;
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}

const PIN_LENGTH = 6;

export default function PinModal({
  visible, mode, title, subtitle, onSuccess, onCancel,
}: PinModalProps) {
  const [pin, setPin]           = useState('');
  const [confirmPin, setConfirm]= useState('');
  const [stage, setStage]       = useState<'enter' | 'confirm'>('enter'); // setup has 2 stages
  const [error, setError]       = useState('');
  const shakeAnim               = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) { setPin(''); setConfirm(''); setStage('enter'); setError(''); }
  }, [visible]);

  const shake = () => {
    setPin('');
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8,   duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8,  duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const handleDigit = (d: string) => {
    if (error) setError('');
    const current = stage === 'confirm' ? confirmPin : pin;
    if (current.length >= PIN_LENGTH) return;
    const next = current + d;

    if (stage === 'confirm') { setConfirm(next); }
    else                     { setPin(next); }

    if (next.length === PIN_LENGTH) {
      setTimeout(() => handleComplete(next), 80);
    }
  };

  const handleDelete = () => {
    if (stage === 'confirm') setConfirm(c => c.slice(0, -1));
    else                     setPin(p => p.slice(0, -1));
    if (error) setError('');
  };

  const handleComplete = (completed: string) => {
    if (mode === 'verify') {
      onSuccess(completed);
      return;
    }

    // Setup mode: first entry -> move to confirm
    if (stage === 'enter') {
      setStage('confirm');
      setConfirm('');
      return;
    }

    // Confirm stage
    if (completed !== pin) {
      setError("PINs don't match. Please try again.");
      shake();
      setStage('enter');
      setPin('');
      setConfirm('');
      return;
    }

    onSuccess(pin);
  };

  const currentPinLength = stage === 'confirm' ? confirmPin.length : pin.length;

  const KEYS = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', '⌫'],
  ];

  const displayTitle    = title    || (mode === 'setup' ? 'Set Vault PIN'    : 'Enter Vault PIN');
  const displaySubtitle = subtitle || (
    mode === 'setup'
      ? (stage === 'enter' ? 'Choose a 6-digit PIN to protect your documents' : 'Re-enter your PIN to confirm')
      : 'Enter your PIN to unlock the vault'
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Icon */}
          <View style={styles.iconRing}>
            <Text style={styles.iconText}>🔐</Text>
          </View>

          <Text style={styles.title}>{displayTitle}</Text>
          <Text style={styles.sub}>
            {stage === 'confirm' ? 'Re-enter your PIN to confirm' : displaySubtitle}
          </Text>

          {/* PIN dots */}
          <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
            {Array(PIN_LENGTH).fill(0).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i < currentPinLength && styles.dotFilled,
                ]}
              />
            ))}
          </Animated.View>

          {/* Error */}
          {error ? <Text style={styles.error}>{error}</Text> : <View style={{ height: 20 }} />}

          {/* Number pad */}
          <View style={styles.pad}>
            {KEYS.map((row, ri) => (
              <View key={ri} style={styles.padRow}>
                {row.map((key, ki) => {
                  if (key === '') return <View key={ki} style={styles.padPlaceholder} />;
                  return (
                    <TouchableOpacity
                      key={ki}
                      style={[styles.padKey, key === '⌫' && styles.padKeyDel]}
                      onPress={() => key === '⌫' ? handleDelete() : handleDigit(key)}
                      activeOpacity={0.65}
                    >
                      <Text style={[styles.padKeyText, key === '⌫' && styles.padKeyDelText]}>
                        {key}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Cancel */}
          <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet:    {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingBottom: 40, paddingTop: 14, alignItems: 'center',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 24 },

  iconRing: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.primaryGlow,
    borderWidth: 1.5, borderColor: colors.borderGold,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, ...shadows.goldGlow,
  },
  iconText: { fontSize: 32 },
  title:    { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  sub:      { fontSize: 13, color: colors.textMuted, marginTop: 6, marginBottom: 28, textAlign: 'center', paddingHorizontal: 32 },

  dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  dot:       { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.border, backgroundColor: 'transparent' },
  dotFilled: { backgroundColor: colors.primary, borderColor: colors.primary, ...shadows.goldGlow },

  error: { fontSize: 13, color: colors.danger, marginBottom: 4, textAlign: 'center', paddingHorizontal: 24 },

  pad:    { width: '100%', paddingHorizontal: spacing.lg, marginTop: 8, gap: 10 },
  padRow: { flexDirection: 'row', justifyContent: 'center', gap: 16 },

  padKey: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  padKeyDel: { backgroundColor: 'transparent', borderColor: 'transparent' },
  padKeyText:    { fontSize: 24, fontWeight: '600', color: colors.text },
  padKeyDelText: { fontSize: 22, color: colors.textSecondary },

  padPlaceholder: { width: 80, height: 80 },

  cancelBtn: { marginTop: 20 },
  cancelText:{ fontSize: 15, color: colors.textMuted, fontWeight: '600' },
});
