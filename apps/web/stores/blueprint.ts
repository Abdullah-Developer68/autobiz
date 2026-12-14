// Blueprint panel domain store for selected version, view tab, and live streamed blueprints.
import type { BlueprintEventPayload, BlueprintRecord } from "@autobiz/types";
import { create } from "zustand";

type BlueprintViewTab = "overview" | "json";

type BlueprintActions = {
  blueprintProjectReset: () => void;
  blueprintVersionSelected: (blueprintId: string) => void;
  blueprintTabChanged: (tab: BlueprintViewTab) => void;
  blueprintReceivedFromStream: (
    projectId: string,
    payload: BlueprintEventPayload,
    sourcePrompt: string,
  ) => void;
  liveBlueprintCleared: () => void;
  revisionInputChanged: (value: string) => void;
  revisionSubmitted: () => void;
};

type BlueprintState = {
  selectedBlueprintId: string | null;
  viewTab: BlueprintViewTab;
  liveBlueprint: BlueprintRecord | null;
  revisionInput: string;
  actions: BlueprintActions;
};

const useBlueprintStore = create<BlueprintState>((set) => ({
  selectedBlueprintId: null,
  viewTab: "overview",
  liveBlueprint: null,
  revisionInput: "",
  actions: {
    blueprintProjectReset: () =>
      set({
        selectedBlueprintId: null,
        viewTab: "overview",
        liveBlueprint: null,
        revisionInput: "",
      }),
    blueprintVersionSelected: (blueprintId) => set({ selectedBlueprintId: blueprintId }),
    blueprintTabChanged: (tab) => set({ viewTab: tab }),
    blueprintReceivedFromStream: (projectId, payload, sourcePrompt) =>
      set({
        selectedBlueprintId: payload.blueprintId,
        liveBlueprint: {
          id: payload.blueprintId,
          projectId,
          version: payload.version,
          status: "draft",
          sourcePrompt: sourcePrompt || "Generated via Byte",
          content: payload.content,
          createdBy: null,
          createdAt: new Date().toISOString(),
          approvedAt: null,
        },
      }),
    liveBlueprintCleared: () => set({ liveBlueprint: null }),
    revisionInputChanged: (value) => set({ revisionInput: value }),
    revisionSubmitted: () => set({ revisionInput: "" }),
  },
}));

export const useSelectedBlueprintId = () => useBlueprintStore((s) => s.selectedBlueprintId);
export const useBlueprintViewTab = () => useBlueprintStore((s) => s.viewTab);
export const useLiveBlueprint = () => useBlueprintStore((s) => s.liveBlueprint);
export const useBlueprintRevisionInput = () => useBlueprintStore((s) => s.revisionInput);
export const useBlueprintActions = () => useBlueprintStore((s) => s.actions);
