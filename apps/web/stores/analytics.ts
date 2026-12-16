// Analytics domain store: active date range, presentation mode and ignored runtime errors.
import { create } from "zustand";
import { ANALYTICS_DATASETS } from "@/lib/sample/analytics";
import type { AnalyticsDataset, AnalyticsRange } from "@/types/analytics";

type AnalyticsActions = {
  rangeSelected: (range: AnalyticsRange) => void;
  presentationEntered: () => void;
  presentationExited: () => void;
  errorIgnored: (id: string) => void;
  errorRestored: (id: string) => void;
};

type AnalyticsState = {
  range: AnalyticsRange;
  presentationMode: boolean;
  ignoredErrorIds: ReadonlyArray<string>;
  actions: AnalyticsActions;
};

const useAnalyticsStore = create<AnalyticsState>((set) => ({
  range: "7d",
  presentationMode: false,
  ignoredErrorIds: [],
  actions: {
    rangeSelected: (range) => set({ range }),
    presentationEntered: () => set({ presentationMode: true }),
    presentationExited: () => set({ presentationMode: false }),
    errorIgnored: (id) =>
      set((s) =>
        s.ignoredErrorIds.includes(id) ? s : { ignoredErrorIds: [...s.ignoredErrorIds, id] },
      ),
    errorRestored: (id) =>
      set((s) => ({ ignoredErrorIds: s.ignoredErrorIds.filter((item) => item !== id) })),
  },
}));

export const useAnalyticsRange = () => useAnalyticsStore((s) => s.range);
export const usePresentationMode = () => useAnalyticsStore((s) => s.presentationMode);
export const useIgnoredErrorIds = () => useAnalyticsStore((s) => s.ignoredErrorIds);
export const useAnalyticsDataset = (): AnalyticsDataset =>
  useAnalyticsStore((s) => ANALYTICS_DATASETS[s.range]);
export const useAnalyticsActions = () => useAnalyticsStore((s) => s.actions);
