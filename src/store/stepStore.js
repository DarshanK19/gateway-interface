import { create } from 'zustand';

export const useStepStore = create((set, get) => ({
  currentStep: 'customer-info',
  history: [],
  sessionData: null,
  sessionError: null,

  goTo: (step) => set((state) => ({
    currentStep: step,
    history: [...state.history, state.currentStep],
  })),

  goBack: () => set((state) => {
    const history = [...state.history];
    const prev = history.pop() || 'customer-info';
    return { currentStep: prev, history };
  }),

  replace: (step) => set({ currentStep: step }),
  setSessionData: (sessionData) => set({ sessionData, sessionError: null }),
  setSessionError: (sessionError) => set({ sessionError }),
  resetSessionData: () => set({ sessionData: null, sessionError: null }),
}));
