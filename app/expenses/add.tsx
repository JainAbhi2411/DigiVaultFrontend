import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { expensesAPI } from '../../services/api';
import { colors, typography, spacing, radius } from '../../constants/theme';
import { EXPENSE_CATEGORIES } from '../(tabs)/expenses';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Net Banking', 'Wallet'];

export default function AddExpenseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [isIncome,      setIsIncome]  = useState(false);
  const [amount,        setAmount]    = useState('');
  const [category,      setCategory]  = useState('food');
  const [description,   setDesc]      = useState('');
  const [date,          setDate]      = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPayment]   = useState('Cash');
  const [notes,         setNotes]     = useState('');
  const [saving,        setSaving]    = useState(false);
  const [loading,       setLoading]   = useState(isEdit);

  useEffect(() => {
    if (isEdit && id) {
      expensesAPI.getOne(id).then((res) => {
        const d = res.data.data;
        setIsIncome(d.is_income);
        setAmount(String(d.amount));
        setCategory(d.category);
        setDesc(d.description || '');
        setDate(d.date);
        setPayment(d.payment_method || 'Cash');
        setNotes(d.notes || '');
      }).catch(() => Alert.alert('Error', 'Could not load entry')).finally(() => setLoading(false));
    }
  }, [id]);

  const handleSave = async () => {
    const parsed = parseFloat(amount.replace(/,/g, ''));
    if (!amount.trim() || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Error', 'Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      const payload = { amount: parsed, category, description: description.trim() || undefined, date, paymentMethod, isIncome, notes: notes.trim() || undefined };
      if (isEdit && id) {
        await expensesAPI.update(id, payload);
      } else {
        await expensesAPI.create(payload);
      }
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Entry', 'Remove this entry permanently?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { if (id) await expensesAPI.delete(id); router.back(); } },
    ]);
  };

  const selectedCat = EXPENSE_CATEGORIES[isIncome ? 'salary' : category] || EXPENSE_CATEGORIES.other;
  const accentColor = isIncome ? colors.success : (EXPENSE_CATEGORIES[category]?.color || colors.primary);

  if (loading) return <View style={styles.loading}><Text style={styles.loadingText}>Loading…</Text></View>;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{isEdit ? 'Edit Entry' : 'New Entry'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {isEdit && (
              <TouchableOpacity onPress={handleDelete}>
                <Text style={styles.deleteHeaderText}>Delete</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleSave} disabled={saving}>
              <Text style={[styles.saveText, { color: accentColor }, saving && { opacity: 0.3 }]}>
                {saving ? '…' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          {/* Expense / Income toggle */}
          <View style={styles.typeToggle}>
            <TouchableOpacity
              style={[styles.typeBtn, !isIncome && { backgroundColor: colors.danger, borderColor: colors.danger }]}
              onPress={() => { setIsIncome(false); if (category === 'salary') setCategory('food'); }}
            >
              <Text style={[styles.typeBtnText, !isIncome && { color: colors.white }]}>Expense</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, isIncome && { backgroundColor: colors.success, borderColor: colors.success }]}
              onPress={() => { setIsIncome(true); setCategory('salary'); }}
            >
              <Text style={[styles.typeBtnText, isIncome && { color: colors.white }]}>Income</Text>
            </TouchableOpacity>
          </View>

          {/* Amount input */}
          <View style={[styles.amountBox, { borderColor: accentColor + '55', backgroundColor: accentColor + '08' }]}>
            <Text style={[styles.rupeeSign, { color: accentColor }]}>₹</Text>
            <TextInput
              style={[styles.amountInput, { color: accentColor }]}
              placeholder="0.00"
              placeholderTextColor={accentColor + '55'}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              autoFocus={!isEdit}
            />
          </View>

          {/* Category grid — only for expenses */}
          {!isIncome && (
            <>
              <Text style={styles.sectionLabel}>Category</Text>
              <View style={styles.catGrid}>
                {Object.entries(EXPENSE_CATEGORIES).filter(([k]) => k !== 'salary').map(([key, cat]) => {
                  const active = category === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[styles.catCard, active && { borderColor: cat.color, backgroundColor: cat.color + '15' }]}
                      onPress={() => setCategory(key)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.catCardIcon}>{cat.icon}</Text>
                      <Text style={[styles.catCardLabel, active && { color: cat.color, fontWeight: '700' }]} numberOfLines={1}>
                        {cat.label}
                      </Text>
                      {active && <View style={[styles.catDot, { backgroundColor: cat.color }]} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Description */}
          <Text style={styles.sectionLabel}>Description</Text>
          <TextInput
            style={styles.input}
            placeholder={isIncome ? 'e.g. Monthly salary, Freelance project…' : 'e.g. Lunch at café, Metro pass…'}
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDesc}
          />

          {/* Payment method — only for expenses */}
          {!isIncome && (
            <>
              <Text style={styles.sectionLabel}>Payment Method</Text>
              <View style={styles.payRow}>
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethod === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.payChip, active && { backgroundColor: accentColor, borderColor: accentColor }]}
                      onPress={() => setPayment(m)}
                    >
                      <Text style={[styles.payChipText, active && { color: colors.white, fontWeight: '700' }]}>{m}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Date */}
          <Text style={styles.sectionLabel}>Date</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
          />

          {/* Notes */}
          <Text style={styles.sectionLabel}>Notes</Text>
          <TextInput
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            placeholder="Any additional notes…"
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: accentColor }, saving && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving…' : isEdit ? '💾 Update Entry' : isIncome ? '+ Record Income' : '- Record Expense'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: colors.background },
  loading:     { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { ...typography.body, color: colors.textSecondary },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backText:         { color: colors.primary, fontSize: 15 },
  topBarTitle:      { ...typography.h3 },
  saveText:         { fontSize: 15, fontWeight: '700' },
  deleteHeaderText: { color: colors.danger, fontSize: 14, fontWeight: '500' },

  content: { padding: spacing.lg, paddingBottom: 80, gap: spacing.md },

  typeToggle: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1, paddingVertical: 12, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border, alignItems: 'center',
    backgroundColor: colors.surface,
  },
  typeBtnText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },

  amountBox: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: radius.xl, borderWidth: 1.5, paddingHorizontal: 20, paddingVertical: 12,
  },
  rupeeSign:   { fontSize: 32, fontWeight: '700', marginRight: 4 },
  amountInput: { flex: 1, fontSize: 40, fontWeight: '800', letterSpacing: -1 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: -4,
  },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catCard: {
    width: '30%', flexGrow: 1,
    backgroundColor: colors.surface, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border,
    paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', gap: 4,
    position: 'relative',
  },
  catCardIcon:  { fontSize: 20 },
  catCardLabel: { fontSize: 10, color: colors.textSecondary, textAlign: 'center' },
  catDot:       { position: 'absolute', top: 6, right: 6, width: 6, height: 6, borderRadius: 3 },

  input: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 15,
  },

  payRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  payChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  payChipText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },

  saveBtn:    { borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
