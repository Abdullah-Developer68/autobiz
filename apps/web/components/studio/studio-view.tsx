// Video Studio screen (ui_storyboard, ui_video, ui_videoclip): 56px top bar, left rail, active stage and Reel AI panel.
"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { SAMPLE_CLIP_PROMPT } from "@/lib/sample/studio";
import { useStudioActions, useStudioViewMode } from "@/stores/studio";
import { EditorStage } from "./editor-stage";
import { ReelChatPanel } from "./reel-chat-panel";
import { StoryboardStage } from "./storyboard-stage";
import { StudioToolRail } from "./studio-tool-rail";
import { StudioTopBar } from "./studio-top-bar";

export function StudioView() {
  const viewMode = useStudioViewMode();
  const { studioStateSynced, reelPanelClosed } = useStudioActions();
  const searchParams = useSearchParams();

  // Sync optional ?view=editor&clip=1&menu=1 params for deep links and visual verification,
  // and keep the Reel AI drawer closed by default on narrow (< xl) viewports.
  useEffect(() => {
    const viewParam = searchParams.get("view");
    const clipParam = searchParams.get("clip") === "1";
    const menuParam = searchParams.get("menu") === "1";
    const view = viewParam === "editor" || clipParam || menuParam ? "editor" : "storyboard";

    studioStateSynced({
      view,
      clipInserted: clipParam,
      insertMenuOpen: menuParam && !clipParam,
      promptDraft: menuParam && !clipParam ? SAMPLE_CLIP_PROMPT : "",
    });
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      reelPanelClosed();
    }
  }, [searchParams, studioStateSynced, reelPanelClosed]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ab-bg">
      <StudioTopBar />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <StudioToolRail />
        {viewMode === "storyboard" ? <StoryboardStage /> : <EditorStage />}
        <ReelChatPanel />
      </div>
    </div>
  );
}
