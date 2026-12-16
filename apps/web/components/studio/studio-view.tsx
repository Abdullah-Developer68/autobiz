// Video Studio placeholder (ui_storyboard, ui_video, ui_videoclip); sample data arrives with the screen build.
"use client";

import { PlaceholderPage } from "@/components/layout";

export function StudioView() {
  return (
    <PlaceholderPage
      crumbs={[{ label: "Video Studio" }]}
      designs={["ui_storyboard", "ui_video", "ui_videoclip"]}
      mascot="reel"
    />
  );
}
