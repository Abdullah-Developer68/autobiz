// Video Studio domain store: view step, storyboard scenes, editor timeline, playhead and Reel AI panel.
import { create } from "zustand";
import {
  GENERATED_SOURDOUGH_CLIP,
  INITIAL_STORYBOARD_SCENES,
  INITIAL_TIMELINE_CLIPS,
} from "@/lib/sample/studio";
import type {
  CameraMove,
  ClipDurationOption,
  EditorToolbarToolId,
  InsertPlacementId,
  StoryboardGenerationMode,
  StoryboardScene,
  StudioAspectRatio,
  StudioToolId,
  StudioViewMode,
  TimelineClip,
} from "@/types/studio";

type StudioActions = {
  viewModeChanged: (view: StudioViewMode) => void;
  aspectRatioSelected: (ratio: StudioAspectRatio) => void;
  reelPanelToggled: () => void;
  reelPanelClosed: () => void;
  railToolSelected: (tool: StudioToolId) => void;
  storyboardModeChanged: (mode: StoryboardGenerationMode) => void;
  sceneSelected: (sceneId: string) => void;
  sceneCameraMoveChanged: (sceneId: string, move: CameraMove) => void;
  toolbarToolSelected: (tool: EditorToolbarToolId) => void;
  clipSelected: (clipId: string) => void;
  playToggled: () => void;
  snapToggled: () => void;
  zoomChanged: (zoom: number) => void;
  playheadMoved: (seconds: number) => void;
  insertPlacementSelected: (placement: InsertPlacementId) => void;
  insertMenuOpenChanged: (open: boolean) => void;
  durationOptionSelected: (duration: ClipDurationOption) => void;
  promptChanged: (value: string) => void;
  sampleClipInserted: () => void;
  sampleClipUndone: () => void;
  studioStateSynced: (params: {
    view: StudioViewMode;
    clipInserted: boolean;
    insertMenuOpen: boolean;
    promptDraft?: string;
  }) => void;
};

type StudioState = {
  viewMode: StudioViewMode;
  aspectRatio: StudioAspectRatio;
  reelPanelOpen: boolean;
  activeRailTool: StudioToolId | null;
  storyboardMode: StoryboardGenerationMode;
  scenes: ReadonlyArray<StoryboardScene>;
  selectedSceneId: string;
  activeToolbarTool: EditorToolbarToolId;
  clips: ReadonlyArray<TimelineClip>;
  selectedClipId: string;
  clipInserted: boolean;
  playing: boolean;
  snapEnabled: boolean;
  zoom: number;
  playheadSec: number;
  insertPlacement: InsertPlacementId;
  insertMenuOpen: boolean;
  durationOption: ClipDurationOption;
  promptDraft: string;
  actions: StudioActions;
};

function buildClips(inserted: boolean): ReadonlyArray<TimelineClip> {
  if (!inserted) return INITIAL_TIMELINE_CLIPS;
  const cleaned = INITIAL_TIMELINE_CLIPS.map((clip) =>
    clip.id === "clip-pistachio" ? { ...clip, badge: undefined } : clip,
  );
  return [...cleaned.slice(0, 2), GENERATED_SOURDOUGH_CLIP, ...cleaned.slice(2)];
}

const useStudioStore = create<StudioState>((set) => ({
  viewMode: "storyboard",
  aspectRatio: "9:16",
  reelPanelOpen: true,
  activeRailTool: null,
  storyboardMode: "enhance",
  scenes: INITIAL_STORYBOARD_SCENES,
  selectedSceneId: "scene-3",
  activeToolbarTool: "select",
  clips: INITIAL_TIMELINE_CLIPS,
  selectedClipId: "clip-pistachio",
  clipInserted: false,
  playing: false,
  snapEnabled: true,
  zoom: 52,
  playheadSec: 8.4,
  insertPlacement: "playhead",
  insertMenuOpen: false,
  durationOption: "5s",
  promptDraft: "",
  actions: {
    viewModeChanged: (viewMode) =>
      set((s) => ({
        viewMode,
        insertMenuOpen: false,
        playheadSec: viewMode === "editor" ? (s.clipInserted ? 10.2 : 8.4) : s.playheadSec,
      })),
    aspectRatioSelected: (aspectRatio) => set({ aspectRatio }),
    reelPanelToggled: () => set((s) => ({ reelPanelOpen: !s.reelPanelOpen })),
    reelPanelClosed: () => set({ reelPanelOpen: false }),
    railToolSelected: (tool) =>
      set((s) => ({ activeRailTool: s.activeRailTool === tool ? null : tool })),
    storyboardModeChanged: (storyboardMode) => set({ storyboardMode }),
    sceneSelected: (selectedSceneId) => set({ selectedSceneId }),
    sceneCameraMoveChanged: (sceneId, cameraMove) =>
      set((s) => ({
        scenes: s.scenes.map((scene) =>
          scene.id === sceneId ? { ...scene, cameraMove } : scene,
        ),
      })),
    toolbarToolSelected: (activeToolbarTool) => set({ activeToolbarTool }),
    clipSelected: (selectedClipId) => set({ selectedClipId }),
    playToggled: () => set((s) => ({ playing: !s.playing })),
    snapToggled: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
    zoomChanged: (zoom) => set({ zoom: Math.max(10, Math.min(100, zoom)) }),
    playheadMoved: (playheadSec) => set({ playheadSec: Math.max(0, playheadSec) }),
    insertPlacementSelected: (insertPlacement) => set({ insertPlacement, insertMenuOpen: false }),
    insertMenuOpenChanged: (insertMenuOpen) => set({ insertMenuOpen }),
    durationOptionSelected: (durationOption) => set({ durationOption }),
    promptChanged: (promptDraft) => set({ promptDraft }),
    sampleClipInserted: () =>
      set({
        viewMode: "editor",
        clipInserted: true,
        clips: buildClips(true),
        selectedClipId: GENERATED_SOURDOUGH_CLIP.id,
        playheadSec: 10.2,
        insertMenuOpen: false,
        promptDraft: "",
      }),
    sampleClipUndone: () =>
      set({
        clipInserted: false,
        clips: buildClips(false),
        selectedClipId: "clip-pistachio",
        playheadSec: 8.4,
        insertMenuOpen: false,
      }),
    studioStateSynced: ({ view, clipInserted, insertMenuOpen, promptDraft }) =>
      set({
        viewMode: view,
        clipInserted,
        clips: buildClips(clipInserted),
        selectedClipId: clipInserted ? GENERATED_SOURDOUGH_CLIP.id : "clip-pistachio",
        playheadSec: clipInserted ? 10.2 : 8.4,
        insertMenuOpen,
        promptDraft: promptDraft ?? "",
        reelPanelOpen: true,
      }),
  },
}));

export const useStudioViewMode = () => useStudioStore((s) => s.viewMode);
export const useStudioAspectRatio = () => useStudioStore((s) => s.aspectRatio);
export const useReelPanelOpen = () => useStudioStore((s) => s.reelPanelOpen);
export const useActiveRailTool = () => useStudioStore((s) => s.activeRailTool);
export const useStoryboardMode = () => useStudioStore((s) => s.storyboardMode);
export const useStoryboardScenes = () => useStudioStore((s) => s.scenes);
export const useSelectedSceneId = () => useStudioStore((s) => s.selectedSceneId);
export const useActiveToolbarTool = () => useStudioStore((s) => s.activeToolbarTool);
export const useTimelineClips = () => useStudioStore((s) => s.clips);
export const useSelectedClipId = () => useStudioStore((s) => s.selectedClipId);
export const useClipInserted = () => useStudioStore((s) => s.clipInserted);
export const useStudioPlaying = () => useStudioStore((s) => s.playing);
export const useStudioSnapEnabled = () => useStudioStore((s) => s.snapEnabled);
export const useStudioZoom = () => useStudioStore((s) => s.zoom);
export const useStudioPlayheadSec = () => useStudioStore((s) => s.playheadSec);
export const useInsertPlacement = () => useStudioStore((s) => s.insertPlacement);
export const useInsertMenuOpen = () => useStudioStore((s) => s.insertMenuOpen);
export const useDurationOption = () => useStudioStore((s) => s.durationOption);
export const useStudioPromptDraft = () => useStudioStore((s) => s.promptDraft);
export const useStudioActions = () => useStudioStore((s) => s.actions);
