import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  checkinIntervalDays: number;
  lastCheckinAt: string;
  // Nominee fields
  isNominee?: boolean;
  nomineeForUserId?: string | null;
  nomineeRecordId?: string | null;
  vaultOwnerName?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => set({ user, isAuthenticated: true }),
  setToken: (token) => set({ token }),

  logout: async () => {
    await SecureStore.deleteItemAsync('authToken');
    await SecureStore.deleteItemAsync('userData');
    set({ user: null, token: null, isAuthenticated: false });
  },

  loadStoredAuth: async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      const userData = await SecureStore.getItemAsync('userData');
      if (token && userData) {
        set({ token, user: JSON.parse(userData), isAuthenticated: true });
      }
    } catch {}
    set({ isLoading: false });
  },
}));

// Dashboard / document store
interface VaultState {
  documents: any[];
  categories: any[];
  stats: any;
  nominees: any[];
  emergencyRequests: any[];
  switchSettings: any;
  setDocuments: (docs: any[]) => void;
  setCategories: (cats: any[]) => void;
  setStats: (stats: any) => void;
  setNominees: (nominees: any[]) => void;
  setEmergencyRequests: (requests: any[]) => void;
  setSwitchSettings: (settings: any) => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  documents: [],
  categories: [],
  stats: null,
  nominees: [],
  emergencyRequests: [],
  switchSettings: null,
  setDocuments: (documents) => set({ documents }),
  setCategories: (categories) => set({ categories }),
  setStats: (stats) => set({ stats }),
  setNominees: (nominees) => set({ nominees }),
  setEmergencyRequests: (emergencyRequests) => set({ emergencyRequests }),
  setSwitchSettings: (switchSettings) => set({ switchSettings }),
}));

// ─── PIN Session Store ───────────────────────────────────────────────────────
// In-memory only — never persisted. Unlocks for 5 minutes then auto-locks.
const PIN_SESSION_MINUTES = 5;

interface PinSessionState {
  isPinUnlocked: boolean;
  pinUnlockedAt: number | null;
  /** PIN held in-memory for the duration of the unlocked session (never persisted) */
  sessionPin: string | null;
  /** Call after successful PIN verification */
  unlockPin: (pin: string) => void;
  /** Manually lock the vault */
  lockPin: () => void;
  /** Returns true if session is still within the 5-min window */
  isSessionValid: () => boolean;
}

export const usePinStore = create<PinSessionState>((set, get) => ({
  isPinUnlocked: false,
  pinUnlockedAt: null,
  sessionPin: null,

  unlockPin: (pin: string) => set({ isPinUnlocked: true, pinUnlockedAt: Date.now(), sessionPin: pin }),

  lockPin: () => set({ isPinUnlocked: false, pinUnlockedAt: null, sessionPin: null }),

  isSessionValid: () => {
    const { isPinUnlocked, pinUnlockedAt } = get();
    if (!isPinUnlocked || !pinUnlockedAt) return false;
    const expired = Date.now() - pinUnlockedAt > PIN_SESSION_MINUTES * 60 * 1000;
    if (expired) {
      set({ isPinUnlocked: false, pinUnlockedAt: null, sessionPin: null });
      return false;
    }
    return true;
  },
}));
