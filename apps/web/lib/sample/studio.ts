// Typed sample data for Video Studio matching ui_storyboard, ui_video and ui_videoclip.
import type {
  CameraMove,
  ClipDurationOption,
  InsertPlacementOption,
  ReelMessage,
  ReelQuickChip,
  StoryboardScene,
  StudioAspectRatio,
  TimelineClip,
} from "@/types/studio";

export const STUDIO_PROJECT_TITLE = "Morning Bake Launch Reel";
export const STUDIO_PROJECT_SUBTITLE = "Crumb & Co. · Saved just now";

export const STUDIO_ASPECT_RATIOS: ReadonlyArray<{ value: StudioAspectRatio; label: string }> = [
  { value: "9:16", label: "9:16" },
  { value: "16:9", label: "16:9" },
  { value: "1:1", label: "1:1" },
];

export const STORYBOARD_STEPS: ReadonlyArray<string> = ["Brief", "Storyboard", "Generate"];

export const STORYBOARD_HEADER = {
  eyebrow: "AI AD STUDIO · CRUMB & CO.",
  headline: "“Skip the 7am line. Your Holiday Box is already boxed.”",
  progressLabel: "5 scenes · 24s of 30s",
  progressPercent: 80,
  appChips: [
    "Pre-order online",
    "Ready by 7am",
    "36-hour sourdough",
    "Free delivery over $40",
  ] as ReadonlyArray<string>,
  footerHint: "Edit any scene inline. Camera moves map to the video model's motion presets.",
};

export const CAMERA_MOVES: ReadonlyArray<CameraMove> = [
  "Dolly in",
  "Tilt up",
  "Tracking",
  "Pan left",
  "Zoom out",
  "Push in",
  "Static",
];

export const INITIAL_STORYBOARD_SCENES: ReadonlyArray<StoryboardScene> = [
  {
    id: "scene-1",
    number: 1,
    durationSec: 4,
    title: "Hook",
    description: 'Early-morning street, the bakery glows. Text: "7am line?"',
    quote: "“It's 6:58 and the line is already around the block...”",
    cameraMove: "Dolly in",
    photo: "/images/photos/baguettes.webp",
  },
  {
    id: "scene-2",
    number: 2,
    durationSec: 5,
    title: "Product",
    description: "Hands score a sourdough loaf, steam rises from the oven.",
    quote: "“Our sourdough takes 36 hours. Your order takes 30 seconds.”",
    cameraMove: "Tilt up",
    photo: "/images/photos/sourdough-loaf.webp",
  },
  {
    id: "scene-3",
    number: 3,
    durationSec: 5,
    title: "App demo",
    description: "Phone shows the Holiday Box page and a pickup slot.",
    quote: "“Pick a box, pick a pickup time, done.”",
    cameraMove: "Tracking",
    photo: "/images/photos/croissants.webp",
  },
  {
    id: "scene-4",
    number: 4,
    durationSec: 5,
    title: "Proof",
    description: "Cardamom buns on a tray, 4.9★ reviews float in.",
    quote: "“1,284 neighbors already switched.”",
    cameraMove: "Pan left",
    photo: "/images/photos/cardamom-buns.webp",
  },
  {
    id: "scene-5",
    number: 5,
    durationSec: 5,
    title: "CTA",
    description: "Boxed bakes on the counter, logo and URL.",
    quote: "“Pre-order at crumbco.com, limited to 300.”",
    cameraMove: "Zoom out",
    photo: "/images/photos/pistachio-cake.webp",
  },
];

export const STORYBOARD_MESSAGES: ReadonlyArray<ReelMessage> = [
  {
    id: "sb-user-1",
    role: "user",
    content: "Make a 30-second ad for the Holiday Box. Focus on skipping the morning line.",
  },
  {
    id: "sb-reel-1",
    role: "assistant",
    content:
      "I read your app and pulled 4 selling points. Here's a 5-scene storyboard, 24 seconds long. Edit any scene, then I'll generate the clips.",
    resultCard: {
      thumbnail: "/images/photos/sliced-bread.webp",
      title: "Holiday Box · Storyboard",
      meta: "5 scenes · 24s · 9:16",
      primaryAction: "edit",
    },
  },
];

export const STORYBOARD_QUICK_CHIPS: ReadonlyArray<ReelQuickChip> = [
  {
    id: "shorter",
    label: "Shorter, 15s",
    icon: "shorter",
    prompt: "Tighten the storyboard to 15 seconds across 3 punchy scenes.",
  },
  {
    id: "playful",
    label: "More playful",
    icon: "playful",
    prompt: "Make the voiceover tone warmer and more playful.",
  },
  {
    id: "voiceover",
    label: "Add voiceover",
    icon: "voiceover",
    prompt: "Write a 24-second founder voiceover script for these scenes.",
  },
  {
    id: "photos",
    label: "Use my photos",
    icon: "photos",
    prompt: "Swap stock frames for my uploaded Crumb & Co. bakery photos.",
  },
];

export const INITIAL_TIMELINE_CLIPS: ReadonlyArray<TimelineClip> = [
  {
    id: "clip-baguettes",
    label: "Morning Baguettes",
    photo: "/images/photos/baguettes.webp",
    durationSec: 4.2,
    caption: "Baked fresh at 4am.",
    tileCount: 3,
    previewPhoto: "/images/photos/baguettes.webp",
    previewCaption: "Baked fresh at 4am.",
  },
  {
    id: "clip-croissants",
    label: "Croissant Flake",
    photo: "/images/photos/croissants.webp",
    durationSec: 4.2,
    caption: "Hand-laminated every morning",
    tileCount: 3,
    previewPhoto: "/images/photos/croissants.webp",
    previewCaption: "Hand-laminated every morning",
  },
  {
    id: "clip-pistachio",
    label: "Holiday Cakes",
    photo: "/images/photos/pistachio-cake.webp",
    durationSec: 5.6,
    caption: "Custom cakes · Free delivery",
    badge: "AI clip · 5s",
    tileCount: 4,
    previewPhoto: "/images/photos/sourdough-loaf.webp",
    previewCaption: "Baked fresh at 4am.",
  },
  {
    id: "clip-cardamom",
    label: "Cardamom Tray",
    photo: "/images/photos/cardamom-buns.webp",
    durationSec: 5.0,
    tileCount: 4,
    previewPhoto: "/images/photos/cardamom-buns.webp",
    previewCaption: "1,284 neighbors already switched.",
  },
  {
    id: "clip-sourdough",
    label: "Sourdough Crust",
    photo: "/images/photos/sourdough-loaf.webp",
    durationSec: 5.0,
    caption: "Order now · crumbco.com",
    tileCount: 4,
    previewPhoto: "/images/photos/sourdough-loaf.webp",
    previewCaption: "Order now · crumbco.com",
  },
];

export const GENERATED_SOURDOUGH_CLIP: TimelineClip = {
  id: "clip-sourdough-steam",
  label: "Sourdough Steam",
  photo: "/images/photos/sliced-bread.webp",
  durationSec: 5.0,
  caption: "Sliced fresh, still warm.",
  badge: "Sourdough Steam",
  tileCount: 4,
  previewPhoto: "/images/photos/sliced-bread.webp",
  previewCaption: "Sliced fresh, still warm.",
  isGenerated: true,
};

export const EDITOR_PRE_INSERT_MESSAGES: ReadonlyArray<ReelMessage> = [
  {
    id: "ed-user-1",
    role: "user",
    content: "Add a steamy sourdough shot right after the croissant clip.",
  },
  {
    id: "ed-reel-1",
    role: "assistant",
    content:
      "On it. I'll match the warm film look and 9:16 framing, then drop a 5s clip at the playhead (00:08.4) and ripple the rest.",
  },
];

export const EDITOR_POST_INSERT_MESSAGES: ReadonlyArray<ReelMessage> = [
  {
    id: "ed-user-1",
    role: "user",
    content: "Add a steamy sourdough shot right after the croissant clip.",
  },
  {
    id: "ed-reel-2",
    role: "assistant",
    content:
      "Done. I generated a 5s clip and inserted it at 00:08.4, after Croissant Flake. Everything after it moved right by 5s.",
    resultCard: {
      thumbnail: "/images/photos/sliced-bread.webp",
      title: "Sourdough Steam",
      meta: "5.0s · 00:08.4 → 00:13.4",
      primaryAction: "undo",
    },
  },
];

export const EDITOR_QUICK_CHIPS: ReadonlyArray<ReelQuickChip> = [
  {
    id: "extend",
    label: "Extend clip +3s",
    icon: "extend",
    prompt: "Extend the selected clip by 3 seconds with matching ambient motion.",
  },
  {
    id: "beat",
    label: "Cut to the beat",
    icon: "beat",
    prompt: "Align all clip cuts to the beats of Warm Acoustic Morning.mp3.",
  },
  {
    id: "broll",
    label: "Fill gaps with B-roll",
    icon: "broll",
    prompt: "Fill any short transitions with warm bakery B-roll.",
  },
  {
    id: "captions",
    label: "Auto-captions",
    icon: "captions",
    prompt: "Regenerate timed captions from the Reel AI voiceover.",
  },
];

export const INSERT_PLACEMENT_OPTIONS: ReadonlyArray<InsertPlacementOption> = [
  { id: "playhead", label: "At playhead", description: "00:08.4" },
  { id: "between-2-3", label: "Between clips 2 & 3", description: "after Croissant Flake" },
  { id: "replace", label: "Replace selected clip", description: "keeps timing" },
  { id: "append", label: "Append to end", description: "after 00:24.0" },
];

export const CLIP_DURATION_OPTIONS: ReadonlyArray<ClipDurationOption> = ["3s", "5s", "8s", "10s"];

export const SAMPLE_CLIP_PROMPT = "Close-up of slicing a warm sourdough loaf, steam rising";

export const VOICEOVER_TRACK_LABEL = "Voiceover · Reel AI";
export const MUSIC_TRACK_LABEL = "Warm Acoustic Morning.mp3";
