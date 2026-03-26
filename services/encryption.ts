import 'react-native-get-random-values'; // polyfill crypto.getRandomValues() for crypto-js in RN
import CryptoJS from 'crypto-js';
import * as FileSystem from 'expo-file-system/legacy';

const SALT = 'DigitalVault_AES_Salt_v1';

/** SHA-256(pin + SALT) — 256-bit hex key */
export function deriveKey(pin: string): string {
  return CryptoJS.SHA256(pin + SALT).toString();
}

/**
 * Reads a file as base64 then AES-256-CBC encrypts it.
 * Returns a base64-encoded string containing IV:ciphertext (hex).
 */
export async function encryptFile(fileUri: string, pin: string): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const key = CryptoJS.enc.Hex.parse(deriveKey(pin));
  const iv  = CryptoJS.lib.WordArray.random(16);

  const encrypted = CryptoJS.AES.encrypt(
    CryptoJS.enc.Base64.parse(base64),
    key,
    { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
  );

  const payload = iv.toString(CryptoJS.enc.Hex) + ':' + encrypted.ciphertext.toString(CryptoJS.enc.Hex);
  return CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(payload));
}

/** Decrypts an encrypted payload string back to base64 file bytes */
export function decryptToBase64(encryptedPayload: string, pin: string): string {
  const raw              = CryptoJS.enc.Base64.parse(encryptedPayload).toString(CryptoJS.enc.Utf8);
  const [ivHex, cipherHex] = raw.split(':');
  const key              = CryptoJS.enc.Hex.parse(deriveKey(pin));
  const iv               = CryptoJS.enc.Hex.parse(ivHex);
  const ciphertext       = CryptoJS.enc.Hex.parse(cipherHex);

  const decrypted = CryptoJS.AES.decrypt(
    { ciphertext } as any,
    key,
    { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
  );

  return decrypted.toString(CryptoJS.enc.Base64);
}

/**
 * Writes an encrypted payload to a temp cache file for upload.
 * Preserves the original filename and MIME type so backend validators accept it.
 * The is_encrypted=true flag tells the app the content is encrypted.
 */
export async function writeEncryptedTempFile(
  encryptedBase64: string,
  originalName: string,
  originalMime: string
): Promise<{ uri: string; name: string; type: string }> {
  const uri = FileSystem.cacheDirectory + 'enc_' + originalName;
  await FileSystem.writeAsStringAsync(uri, encryptedBase64, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return { uri, name: originalName, type: originalMime };
}

/** Decrypts a downloaded .enc file and saves the plaintext to temp cache */
export async function decryptToTempFile(
  encryptedBase64: string,
  pin: string,
  outputName: string
): Promise<string> {
  const decryptedBase64 = decryptToBase64(encryptedBase64, pin);
  const uri             = FileSystem.cacheDirectory + outputName;
  await FileSystem.writeAsStringAsync(uri, decryptedBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return uri;
}

/** Downloads an encrypted file from a URL, decrypts it, writes to cache */
export async function downloadAndDecrypt(
  signedUrl: string,
  pin: string,
  fileName: string
): Promise<string> {
  const encPath = FileSystem.cacheDirectory + fileName + '.enc';
  await FileSystem.downloadAsync(signedUrl, encPath);
  const encContent = await FileSystem.readAsStringAsync(encPath, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return decryptToTempFile(encContent, pin, fileName);
}
