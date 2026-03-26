import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Platform,
} from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { documentsAPI } from '../../services/api';
import { useVaultStore } from '../../store';
import { colors, typography, spacing, radius, categoryColors } from '../../constants/theme';
import PinModal from '../../components/PinModal';
import { hasPin, setupPin, verifyPin } from '../../services/pinService';
import { encryptFile, writeEncryptedTempFile } from '../../services/encryption';

export default function UploadScreen() {
  const { categories, setCategories } = useVaultStore();
  const [title, setTitle]                   = useState('');
  const [description, setDescription]       = useState('');
  const [selectedCategoryId, setCategoryId] = useState<string | null>(null);
  const [isSensitive, setIsSensitive]       = useState(false);
  const [tags, setTags]                     = useState('');
  const [file, setFile]                     = useState<{ uri: string; name: string; type: string; size?: number } | null>(null);
  const [uploading, setUploading]           = useState(false);

  // PIN modal state
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinModalMode, setPinModalMode]       = useState<'setup' | 'verify'>('verify');
  const pendingUploadRef                      = useRef<string | null>(null); // stores pin after verification

  useEffect(() => {
    if (categories.length === 0) {
      documentsAPI.getCategories().then((r) => setCategories(r.data.data)).catch(() => {});
    }
  }, []);

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setFile({ uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/octet-stream', size: asset.size });
        if (!title) setTitle(asset.name.replace(/\.[^/.]+$/, ''));
      }
    } catch {
      Alert.alert('Error', 'Could not pick document');
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Please allow photo library access'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.9 });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const name = `image_${Date.now()}.jpg`;
      setFile({ uri: asset.uri, name, type: 'image/jpeg', size: asset.fileSize });
      if (!title) setTitle(`Image ${new Date().toLocaleDateString()}`);
    }
  };

  const handleSensitiveToggle = () => {
    setIsSensitive(!isSensitive);
  };

  /** Called when the Upload button is tapped */
  const handleUploadTap = async () => {
    if (!title.trim()) { Alert.alert('Error', 'Please enter a title'); return; }

    // If sensitive and no file: plain upload (no need to encrypt metadata-only doc)
    if (!isSensitive || !file) {
      await doUpload(null);
      return;
    }

    // Sensitive + has file: need PIN
    const pinExists = await hasPin();
    setPinModalMode(pinExists ? 'verify' : 'setup');
    setPinModalVisible(true);
  };

  /** Called when PIN modal succeeds */
  const handlePinSuccess = async (pin: string) => {
    setPinModalVisible(false);
    if (pinModalMode === 'setup') {
      // First time: save PIN then proceed
      await setupPin(pin);
    } else {
      // Verify
      const valid = await verifyPin(pin);
      if (!valid) {
        Alert.alert('Wrong PIN', 'The PIN you entered is incorrect.');
        return;
      }
    }
    await doUpload(pin);
  };

  /** Actual upload, with optional encryption */
  const doUpload = async (pin: string | null) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      if (description)       formData.append('description', description);
      if (selectedCategoryId) formData.append('categoryId', selectedCategoryId);
      formData.append('isSensitive', String(isSensitive));
      if (tags) formData.append('tags', JSON.stringify(tags.split(',').map((t) => t.trim()).filter(Boolean)));

      if (file) {
        let uploadFile = file;

        if (pin && isSensitive) {
          // Encrypt the file before upload
          const encBase64  = await encryptFile(file.uri, pin);
          const encFile    = await writeEncryptedTempFile(encBase64, file.name, file.type);
          formData.append('isEncrypted', 'true');
          uploadFile = encFile;
        }

        formData.append('file', { uri: uploadFile.uri, name: uploadFile.name, type: uploadFile.type } as any);
      }

      await documentsAPI.create(formData);
      Alert.alert('✅ Uploaded!', `"${title}" has been added to your vault.${isSensitive && file ? '\n\n🔒 File encrypted with your Vault PIN.' : ''}`, [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Upload Failed', err.response?.data?.message || 'Something went wrong');
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <PinModal
        visible={pinModalVisible}
        mode={pinModalMode}
        title={pinModalMode === 'setup' ? 'Set Your Vault PIN' : 'Enter Vault PIN'}
        subtitle={pinModalMode === 'setup' ? 'Choose a PIN to encrypt your sensitive documents' : 'Confirm your PIN to encrypt and upload'}
        onSuccess={handlePinSuccess}
        onCancel={() => setPinModalVisible(false)}
      />

      {/* Header bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
        <Text style={styles.topBarTitle}>Upload Document</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* File picker */}
        <View style={styles.filePickerRow}>
          <TouchableOpacity style={styles.filePickerBtn} onPress={pickDocument}>
            <Text style={styles.filePickerEmoji}>📄</Text>
            <Text style={styles.filePickerText}>File / PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.filePickerBtn} onPress={pickImage}>
            <Text style={styles.filePickerEmoji}>🖼️</Text>
            <Text style={styles.filePickerText}>Image</Text>
          </TouchableOpacity>
        </View>

        {file && (
          <View style={styles.selectedFile}>
            <Text style={styles.selectedFileIcon}>📎</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.selectedFileName} numberOfLines={1}>{file.name}</Text>
              {file.size && <Text style={styles.selectedFileSize}>{(file.size / 1024).toFixed(0)} KB</Text>}
            </View>
            <TouchableOpacity onPress={() => setFile(null)}><Text style={{ color: colors.danger, fontSize: 18 }}>✕</Text></TouchableOpacity>
          </View>
        )}

        {/* Form fields */}
        <TextInput label="Document Title *" value={title} onChangeText={setTitle} mode="outlined" style={styles.input} outlineColor={colors.border} activeOutlineColor={colors.primary} textColor={colors.text} theme={{ colors: { onSurfaceVariant: colors.textSecondary } }} />
        <TextInput label="Description (optional)" value={description} onChangeText={setDescription} mode="outlined" multiline numberOfLines={3} style={styles.input} outlineColor={colors.border} activeOutlineColor={colors.primary} textColor={colors.text} theme={{ colors: { onSurfaceVariant: colors.textSecondary } }} />
        <TextInput label="Tags (comma-separated)" value={tags} onChangeText={setTags} mode="outlined" style={styles.input} outlineColor={colors.border} activeOutlineColor={colors.primary} textColor={colors.text} placeholder="e.g. aadhaar, 2024, identity" theme={{ colors: { onSurfaceVariant: colors.textSecondary } }} />

        {/* Category selector */}
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => {
            const catColor = categoryColors[cat.slug] || colors.primary;
            const isActive = selectedCategoryId === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catCard, isActive && { borderColor: catColor, backgroundColor: catColor + '22' }]}
                onPress={() => setCategoryId(isActive ? null : cat.id)}
              >
                <Text style={[styles.catCardText, isActive && { color: catColor, fontWeight: '700' }]}>{cat.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Sensitive toggle */}
        <TouchableOpacity style={[styles.sensitiveToggle, isSensitive && styles.sensitiveActive]} onPress={handleSensitiveToggle}>
          <View>
            <Text style={styles.sensitiveText}>🔒 Mark as Sensitive</Text>
            {isSensitive && file && (
              <Text style={styles.sensitiveHint}>File will be AES-256 encrypted before upload</Text>
            )}
          </View>
          <View style={[styles.toggleDot, isSensitive && styles.toggleDotActive]} />
        </TouchableOpacity>

        {/* Encryption info card */}
        {isSensitive && file && (
          <View style={styles.encryptionCard}>
            <Text style={styles.encryptionIcon}>🛡</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.encryptionTitle}>End-to-End Encrypted</Text>
              <Text style={styles.encryptionDesc}>
                Your file will be encrypted with AES-256 using your Vault PIN before it leaves your device. Only you can decrypt it.
              </Text>
            </View>
          </View>
        )}

        <Button
          mode="contained"
          onPress={handleUploadTap}
          loading={uploading}
          disabled={uploading}
          style={styles.uploadBtn}
          contentStyle={styles.uploadBtnContent}
          labelStyle={styles.uploadBtnLabel}
        >
          {uploading ? 'Encrypting & Uploading...' : (isSensitive && file ? '🔒 Encrypt & Add to Vault' : 'Add to Vault')}
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  cancelText: { color: colors.primary, fontSize: 16 },
  topBarTitle: { ...typography.h3 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  filePickerRow: { flexDirection: 'row', gap: spacing.md },
  filePickerBtn: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', padding: spacing.lg, alignItems: 'center', gap: 8 },
  filePickerEmoji: { fontSize: 28 },
  filePickerText: { ...typography.bodySmall, color: colors.textSecondary },
  selectedFile: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary + '15', borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.primary + '44' },
  selectedFileIcon: { fontSize: 20 },
  selectedFileName: { ...typography.body, flex: 1 },
  selectedFileSize: { ...typography.caption },
  input: { backgroundColor: colors.surface },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: -4 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catCard: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  catCardText: { ...typography.bodySmall, color: colors.textSecondary },
  sensitiveToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  sensitiveActive: { borderColor: colors.danger + '88', backgroundColor: colors.danger + '10' },
  sensitiveText: { ...typography.body, color: colors.text },
  sensitiveHint: { fontSize: 11, color: colors.danger, marginTop: 2 },
  toggleDot: { width: 24, height: 14, borderRadius: 7, backgroundColor: colors.border },
  toggleDotActive: { backgroundColor: colors.danger },
  encryptionCard: {
    flexDirection: 'row', gap: 12, alignItems: 'flex-start',
    backgroundColor: colors.primaryGlow, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.borderGold,
    padding: spacing.md,
  },
  encryptionIcon:  { fontSize: 24, marginTop: 2 },
  encryptionTitle: { fontSize: 14, fontWeight: '800', color: colors.primary, marginBottom: 4 },
  encryptionDesc:  { fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
  uploadBtn: { backgroundColor: colors.primary, borderRadius: radius.md, marginTop: 4 },
  uploadBtnContent: { paddingVertical: 6 },
  uploadBtnLabel: { fontSize: 16, fontWeight: '700' },
});
