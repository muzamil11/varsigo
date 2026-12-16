'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isAdminEmail } from '@/lib/admin';
import type { UserRow } from '@/lib/database.types';

interface AuthState {
  firebaseUid: string | null;
  user: UserRow | null;
  hasHydrated: boolean;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
  setUser: (firebaseUid: string, user: UserRow) => void;
  updateUser: (user: UserRow) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      firebaseUid: null,
      user: null,
      hasHydrated: false,
      isAuthenticated: () => Boolean(get().firebaseUid && get().user),
      isAdmin: () => isAdminEmail(get().user?.email),
      setUser: (firebaseUid, user) => set({ firebaseUid, user }),
      updateUser: (user) => set({ user }),
      logout: () => set({ firebaseUid: null, user: null }),
    }),
    {
      name: 'varsigo-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ firebaseUid: state.firebaseUid, user: state.user }),
    },
  ),
);

// localStorage is synchronous, so persist has normally finished hydrating by
// the time this line runs and onFinishHydration would never fire. Check first,
// and only listen if it is still pending. Pages use `hasHydrated` to tell
// "still reading" from "nobody is signed in"; React still hydrates with the
// initial `false`, so server and client markup match.
if (useAuthStore.persist?.hasHydrated()) {
  useAuthStore.setState({ hasHydrated: true });
} else {
  useAuthStore.persist?.onFinishHydration(() => useAuthStore.setState({ hasHydrated: true }));
}

// If storage is blocked, carry on signed out rather than loading forever.
if (typeof window !== 'undefined') {
  setTimeout(() => {
    if (!useAuthStore.getState().hasHydrated) useAuthStore.setState({ hasHydrated: true });
  }, 1500);
}
