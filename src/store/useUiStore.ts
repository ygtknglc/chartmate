import { create } from 'zustand';

interface ConfirmRequest {
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

// Short-lived UI state that is never persisted or undone.
interface UiState {
  confirmRequest: ConfirmRequest | null;
  quickAddOpen: boolean;
  todayOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  toggleToday: () => void;
  focusSession: { nodeId: string; startedAt: number } | null;
  view: 'timeline' | 'summary' | null;
  startFocus: (nodeId: string) => void;
  endFocus: () => void;
  setView: (view: 'timeline' | 'summary' | null) => void;
  askConfirm: (request: ConfirmRequest) => void;
  closeConfirm: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  confirmRequest: null,
  quickAddOpen: false,
  todayOpen: false,
  focusSession: null,
  view: null,
  startFocus: (nodeId) => set({ focusSession: { nodeId, startedAt: Date.now() }, view: null }),
  endFocus: () => set({ focusSession: null }),
  setView: (view) => set({ view }),
  setQuickAddOpen: (quickAddOpen) => set({ quickAddOpen }),
  toggleToday: () => set((s) => ({ todayOpen: !s.todayOpen })),
  askConfirm: (confirmRequest) => set({ confirmRequest }),
  closeConfirm: () => set({ confirmRequest: null }),
}));
