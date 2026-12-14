// Toast notification domain store.
import { create } from "zustand";
import type { ToastItem, ToastVariant } from "@/types/toast";

type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
};

type ToastActions = {
  toastPushed: (input: ToastInput) => string;
  toastDismissed: (id: string) => void;
  toastsCleared: () => void;
};

type ToastState = {
  toasts: ToastItem[];
  actions: ToastActions;
};

let toastSeq = 0;

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  actions: {
    toastPushed: (input) => {
      const id = `toast-${++toastSeq}`;
      const item: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? "default",
      };
      set((s) => ({ toasts: [...s.toasts.slice(-3), item] }));
      return id;
    },
    toastDismissed: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    toastsCleared: () => set({ toasts: [] }),
  },
}));

export const useToasts = () => useToastStore((s) => s.toasts);
export const useToastActions = () => useToastStore((s) => s.actions);
