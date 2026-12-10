import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface OnboardingState {
  dismissedAt: number | null;
  remindAfterDays: number;
  dismiss: (remindAfterDays?: number) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      dismissedAt: null,
      remindAfterDays: 7,
      dismiss: (remindAfterDays = 7) => set({ dismissedAt: Date.now(), remindAfterDays }),
      reset: () => set({ dismissedAt: null }),
    }),
    { name: 'emergelys-onboarding' }
  )
);
