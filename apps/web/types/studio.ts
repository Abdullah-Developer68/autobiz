// Domain types for Video Studio (Storyboard, Video Editor, Timeline and Reel AI chat).

export type StudioViewMode = "storyboard" | "editor";

export type StudioAspectRatio = "9:16" | "16:9" | "1:1";

export type StoryboardGenerationMode = "enhance" | "scratch";

export type StudioToolId =
  | "media"
  | "ai-clips"
  | "record"
  | "text"
  | "music"
  | "voice"
  | "captions"
  | "transitions"
  | "templates";

export type EditorToolbarToolId =
  | "select"
  | "crop"
  | "split"
  | "ripple"
  | "speed"
  | "volume"
  | "adjust"
  | "filters"
  | "effects"
  | "eraser"
  | "flip"
  | "layers"
  | "transform"
  | "duplicate"
  | "delete";

export type InsertPlacementId = "playhead" | "between-2-3" | "replace" | "append";

export type ClipDurationOption = "3s" | "5s" | "8s" | "10s";

export type CameraMove =
  | "Dolly in"
  | "Tilt up"
  | "Tracking"
  | "Pan left"
  | "Zoom out"
  | "Push in"
  | "Static";

export type StoryboardScene = {
  id: string;
  number: number;
  durationSec: number;
  title: string;
  description: string;
  quote: string;
  cameraMove: CameraMove;
  photo: string;
};

export type TimelineClip = {
  id: string;
  label: string;
  photo: string;
  durationSec: number;
  caption?: string;
  badge?: string;
  tileCount: number;
  previewPhoto?: string;
  previewCaption?: string;
  isGenerated?: boolean;
};

export type ReelResultCard = {
  thumbnail: string;
  title: string;
  meta: string;
  primaryAction: "edit" | "undo";
};

export type ReelMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  resultCard?: ReelResultCard;
};

export type ReelQuickChip = {
  id: string;
  label: string;
  icon: "extend" | "beat" | "broll" | "captions" | "shorter" | "playful" | "voiceover" | "photos";
  prompt: string;
};

export type InsertPlacementOption = {
  id: InsertPlacementId;
  label: string;
  description: string;
};
