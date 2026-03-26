import 'react-native-get-random-values';
import * as SecureStore from 'expo-secure-store';
import CryptoJS from 'crypto-js';

const PIN_HASH_KEY  = 'vault_pin_hash';
const PIN_SALT_KEY  = 'vault_pin_salt';

function hashPin(pin: string, salt: string): string {
  return CryptoJS.SHA256(pin + salt).toString();
}

/** Returns true if a vault PIN has been set */
export async function hasPin(): Promise<boolean> {
  const hash = await SecureStore.getItemAsync(PIN_HASH_KEY);
  return !!hash;
}

/** Sets up a new vault PIN — stores SHA-256 hash + salt in SecureStore */
export async function setupPin(pin: string): Promise<void> {
  const salt = CryptoJS.lib.WordArray.random(16).toString();
  const hash = hashPin(pin, salt);
  await SecureStore.setItemAsync(PIN_SALT_KEY, salt);
  await SecureStore.setItemAsync(PIN_HASH_KEY, hash);
}

/** Verifies the entered PIN against the stored hash. Returns true if correct */
export async function verifyPin(pin: string): Promise<boolean> {
  const [storedHash, salt] = await Promise.all([
    SecureStore.getItemAsync(PIN_HASH_KEY),
    SecureStore.getItemAsync(PIN_SALT_KEY),
  ]);
  if (!storedHash || !salt) return false;
  return hashPin(pin, salt) === storedHash;
}

/** Deletes the stored PIN (e.g., on account reset) */
export async function clearPin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_HASH_KEY);
  await SecureStore.deleteItemAsync(PIN_SALT_KEY);
}

/** Changes the vault PIN (verifies old, sets new) */
export async function changePin(oldPin: string, newPin: string): Promise<boolean> {
  const valid = await verifyPin(oldPin);
  if (!valid) return false;
  await setupPin(newPin);
  return true;
}
