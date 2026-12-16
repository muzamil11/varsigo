'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface PrivacyState {
  accepted: boolean;
  hasHydrated: boolean;
  accept: () => void;
}

/** Whether the user has accepted the Privacy Notice (app/privacy-notice),
 *  shown once right after name entry, before the rest of the app. Persisted
 *  so it's never shown again after the first acceptance. */
export const usePrivacyStore = create<PrivacyState>()(
  persist(
    (set) => ({
      accepted: false,
      hasHydrated: false,
      accept: () => set({ accepted: true }),
    }),
    {
      name: 'varsigo-privacy',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ accepted: state.accepted }),
    },
  ),
);

// localStorage is synchronous, so persist has normally finished hydrating by
// the time this line runs and onFinishHydration would never fire. Check first,
// and only listen if it is still pending. Pages use `hasHydrated` to tell
// "still reading" from "nobody is signed in"; React still hydrates with the
// initial `false`, so server and client markup match.
if (usePrivacyStore.persist?.hasHydrated()) {
  usePrivacyStore.setState({ hasHydrated: true });
} else {
  usePrivacyStore.persist?.onFinishHydration(() => usePrivacyStore.setState({ hasHydrated: true }));
}

// If storage is blocked, carry on signed out rather than loading forever.
if (typeof window !== 'undefined') {
  setTimeout(() => {
    if (!usePrivacyStore.getState().hasHydrated) usePrivacyStore.setState({ hasHydrated: true });
  }, 1500);
}
